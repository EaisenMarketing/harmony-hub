import { useState, useRef, useCallback, useEffect } from 'react';
import { createMix, loadDrums, newAudioContext, playDrum, type DrumHit, type Mix } from '@/lib/sound/bank';
import { drift, sway } from '@/lib/sound/grooves';
import { startLoop } from '@/lib/sound/loop';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Square, Volume2 } from 'lucide-react';

interface DrumPattern {
  name: string;
  style: string;
  kick: number[];
  snare: number[];
  hihat: number[];
  steps: number;
  /** Se toca en el platillo ride en vez del hi-hat. */
  ride?: boolean;
  /** 0.5 = corcheas iguales; más = con swing. */
  swing?: number;
  defaultBpm: number;
}

const DRUM_PATTERNS: DrumPattern[] = [
  {
    name: 'Rock Básico', style: 'Rock',
    kick:  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    steps: 16, defaultBpm: 110,
  },
  {
    name: 'Pop Groove', style: 'Pop',
    kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    steps: 16, defaultBpm: 100,
  },
  {
    name: 'Funk', style: 'Funk',
    kick:  [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,0,0],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0],
    hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    steps: 16, defaultBpm: 95,
  },
  {
    name: 'Bossa Nova', style: 'Latin',
    kick:  [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
    snare: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    steps: 16, defaultBpm: 130,
  },
  {
    name: 'Blues Shuffle', style: 'Blues',
    kick:  [1,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    steps: 16, defaultBpm: 80, swing: 0.65,
  },
  {
    name: 'Reggaeton', style: 'Urbano',
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,1, 0,0,0,1, 0,0,0,1, 0,0,0,1],
    hihat: [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    steps: 16, defaultBpm: 90,
  },
  {
    name: 'Metal Double Bass', style: 'Metal',
    kick:  [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hihat: [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    steps: 16, defaultBpm: 140,
  },
  {
    name: 'Jazz Swing', style: 'Jazz',
    kick:  [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
    snare: [0,0,0,0, 0,0,1,0, 0,0,0,0, 0,1,0,0],
    hihat: [1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,1,0],
    steps: 16, defaultBpm: 135, ride: true, swing: 0.64,
  },
];

/** Fuerza de cada golpe según dónde cae: el tiempo pesa más que la subdivisión. */
const accent = (step: number, voice: 'kick' | 'snare' | 'cymbal') =>
  voice === 'cymbal' ? (step % 4 === 0 ? 0.72 : step % 2 === 0 ? 0.5 : 0.32)
    : voice === 'snare' ? (step % 4 === 0 ? 0.82 : 0.45) : step % 8 === 0 ? 0.88 : 0.68;

export const DrumTracksPlayer = () => {
  const [selectedPattern, setSelectedPattern] = useState(0);
  const [bpm, setBpm] = useState(DRUM_PATTERNS[0].defaultBpm);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [volume, setVolume] = useState(80);

  const session = useRef<{ ctx: AudioContext; mix: Mix; stopLoop?: () => void; timers: number[] } | null>(null);
  const live = useRef({ bpm, volume });
  live.current = { bpm, volume };

  useEffect(() => { if (session.current) session.current.mix.drums.gain.value = volume / 80; }, [volume]);

  const stop = useCallback(() => {
    const s = session.current;
    session.current = null;
    if (s) { s.stopLoop?.(); s.timers.forEach(clearTimeout); void s.ctx.close(); }
    setIsPlaying(false);
    setCurrentStep(-1);
  }, []);

  const play = useCallback(async () => {
    const ctx = newAudioContext();
    const s = { ctx, mix: createMix(ctx), timers: [] as number[], stopLoop: undefined as (() => void) | undefined };
    session.current = s;
    s.mix.drums.gain.value = live.current.volume / 80;
    setIsPlaying(true);
    await loadDrums();
    if (session.current !== s) return;
    const pattern = DRUM_PATTERNS[selectedPattern];
    const swing = pattern.swing ?? 0.5;
    s.stopLoop = startLoop(ctx, (n) => (60 / live.current.bpm / 2) * (n % 4 < 2 ? swing : 1 - swing), (n, at) => {
      const step = n % pattern.steps;
      const hit = (h: DrumHit, v: number) => playDrum(ctx, s.mix.drums, h, Math.max(ctx.currentTime, at + drift(4)), sway(v));
      if (pattern.kick[step]) hit('kick', accent(step, 'kick'));
      if (pattern.snare[step]) hit('snare', accent(step, 'snare'));
      if (pattern.hihat[step]) hit(pattern.ride ? 'ride' : 'hat', accent(step, 'cymbal'));
      if (n > 0 && n % (pattern.steps * 8) === 0) hit('crash', 0.5); // cada ocho compases
      s.timers.push(window.setTimeout(() => setCurrentStep(step), Math.max(0, (at - ctx.currentTime) * 1000)));
      if (s.timers.length > 64) s.timers.splice(0, 32);
    });
  }, [selectedPattern]);

  const togglePlay = () => {
    if (isPlaying) stop();
    else void play();
  };

  useEffect(() => {
    if (isPlaying) { stop(); }
    setBpm(DRUM_PATTERNS[selectedPattern].defaultBpm);
  }, [selectedPattern]);

  useEffect(() => () => { stop(); }, [stop]);

  const pattern = DRUM_PATTERNS[selectedPattern];

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-foreground">🥁 Tracks de Batería</h2>

      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Selecciona un patrón</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DRUM_PATTERNS.map((p, i) => (
              <Button
                key={i}
                variant={selectedPattern === i ? 'default' : 'outline'}
                size="sm"
                className="text-xs h-auto py-2 flex flex-col"
                onClick={() => setSelectedPattern(i)}
              >
                <span className="font-semibold">{p.name}</span>
                <span className="text-[10px] opacity-70">{p.style}</span>
              </Button>
            ))}
          </div>

          <div className="space-y-1.5">
            {(['kick', 'snare', 'hihat'] as const).map(drum => (
              <div key={drum} className="flex items-center gap-1.5">
                <span className="text-[10px] text-muted-foreground w-10 shrink-0 text-right">
                  {drum === 'kick' ? 'Bombo' : drum === 'snare' ? 'Caja' : 'HiHat'}
                </span>
                <div className="flex gap-0.5 flex-1">
                  {pattern[drum].map((val, i) => (
                    <div
                      key={i}
                      className={`h-5 flex-1 rounded-sm transition-all ${
                        currentStep === i
                          ? val ? 'bg-primary scale-110' : 'bg-primary/20'
                          : val ? 'bg-primary/60' : 'bg-muted'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <Button
              onClick={togglePlay}
              size="lg"
              className="gap-2"
              variant={isPlaying ? 'destructive' : 'default'}
            >
              {isPlaying ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              {isPlaying ? 'Detener' : 'Reproducir'}
            </Button>

            <div className="flex items-center gap-3 flex-1 w-full">
              <span className="text-sm text-muted-foreground whitespace-nowrap">BPM: {bpm}</span>
              <Slider
                value={[bpm]}
                onValueChange={([v]) => { setBpm(v); }}
                min={40}
                max={200}
                step={1}
                className="flex-1"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Volume2 className="w-4 h-4 text-muted-foreground" />
              <Slider
                value={[volume]}
                onValueChange={([v]) => setVolume(v)}
                min={0}
                max={100}
                step={1}
                className="w-24"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
