import { analyzeAudio } from './analyze';

self.onmessage = (e: MessageEvent<{ pcm: Float32Array; rate: number }>) => {
  try {
    const result = analyzeAudio(e.data.pcm, e.data.rate, (p) => self.postMessage({ progress: p }));
    self.postMessage({ result });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
