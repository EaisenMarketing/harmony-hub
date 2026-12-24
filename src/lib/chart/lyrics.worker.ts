// Transcribe la letra en el dispositivo del alumno: el audio nunca sale del navegador.
import { env, pipeline } from '@huggingface/transformers';

env.allowLocalModels = false;

const MODEL = 'onnx-community/whisper-base_timestamped';

self.onmessage = async (e: MessageEvent<{ pcm: Float32Array; language: string }>) => {
  try {
    const files = new Map<string, [number, number]>();
    const asr = await pipeline('automatic-speech-recognition', MODEL, {
      dtype: 'q8',
      progress_callback: (p) => {
        if (p.status !== 'progress') return;
        files.set(p.file, [p.loaded, p.total]);
        let loaded = 0;
        let total = 0;
        files.forEach(([l, t]) => { loaded += l; total += t; });
        self.postMessage({ stage: 'download', progress: total ? loaded / total : 0 });
      },
    });

    const { pcm, language } = e.data;
    const RATE = 16000;
    const STEP = 25 * RATE;
    const words: { t: number; text: string }[] = [];
    // Por tramos propios para poder informar del avance real.
    for (let from = 0; from < pcm.length; from += STEP) {
      self.postMessage({ stage: 'listen', progress: from / pcm.length });
      const part = pcm.slice(from, Math.min(pcm.length, from + STEP + 3 * RATE));
      if (part.length < RATE) break;
      const out = await asr(part, {
        ...(language === 'auto' ? {} : { language }), task: 'transcribe', return_timestamps: 'word',
      });
      const chunks = (Array.isArray(out) ? out[0] : out).chunks ?? [];
      const seen = words.length ? words[words.length - 1].t : -1;
      for (const c of chunks) {
        const t = from / RATE + (c.timestamp[0] ?? 0);
        // El tramo se solapa 3 s con el siguiente: cada palabra se toma una sola vez.
        if (t <= seen + 0.05 || (c.timestamp[0] ?? 0) >= STEP / RATE) continue;
        words.push({ t, text: c.text.trim() });
      }
    }
    self.postMessage({ result: words });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
