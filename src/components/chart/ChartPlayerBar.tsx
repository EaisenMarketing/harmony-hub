import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { useChartPlayer } from '@/lib/chart/useChartPlayer';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export const ChartPlayerBar = ({ player, duration }: { player: ReturnType<typeof useChartPlayer>; duration: number }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" onClick={() => player.seek(player.time - 5)} aria-label="Retroceder 5 segundos">
        <RotateCcw className="w-4 h-4" />
      </Button>
      <Button size="icon" className="rounded-full h-11 w-11" onClick={player.toggle} aria-label={player.playing ? 'Pausar' : 'Reproducir'}>
        {player.playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
      </Button>
      <Button variant="ghost" size="icon" onClick={() => player.seek(player.time + 5)} aria-label="Avanzar 5 segundos">
        <RotateCw className="w-4 h-4" />
      </Button>
    </div>
    <div className="flex items-center gap-3 flex-1 min-w-[180px]">
      <Slider value={[player.time]} max={duration} step={0.1} onValueChange={([v]) => player.seek(v)} aria-label="Posición en la canción" className="[&>span:first-child]:bg-muted" />
      <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">{clock(player.time)} / {clock(duration)}</span>
    </div>
    <div className="flex items-center gap-2">
      <Select value={player.source} onValueChange={(v) => player.setSource(v as 'audio' | 'chords')}>
        <SelectTrigger className="h-9 w-[150px]" aria-label="Qué suena"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="audio" disabled={!player.hasAudio}>Canción original</SelectItem>
          <SelectItem value="chords">Solo acordes</SelectItem>
        </SelectContent>
      </Select>
      <Select value={String(player.rate)} onValueChange={(v) => player.setRate(Number(v))}>
        <SelectTrigger className="h-9 w-[82px]" aria-label="Velocidad"><SelectValue /></SelectTrigger>
        <SelectContent>
          {[0.5, 0.75, 0.9, 1, 1.25].map((r) => <SelectItem key={r} value={String(r)}>{r}×</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  </div>
);
