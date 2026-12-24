// Puente entre la interfaz y los workers: decodifica el archivo y lanza el análisis.
import AnalyzeWorker from './analyze.worker?worker';
import { ANALYSIS_RATE, type AudioAnalysis } from './analyze';
import type { ChartWord } from './model';

export const MAX_AUDIO_BYTES = 80 * 1024 * 1024;
export const MAX_AUDIO_SECONDS = 12 * 60;

export async function decodeAudio(blob: Blob): Promise<AudioBuffer> {
  const bytes = await blob.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, 44100);
  try {
    return await ctx.decodeAudioData(bytes);
  } catch {
    throw new Error('No pudimos leer este archivo. Prueba con MP3, WAV o M4A.');
  }
}

async function resampleMono(buffer: AudioBuffer, rate: number): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, Math.max(1, Math.ceil(buffer.duration * rate)), rate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(ctx.destination);
  src.start();
  return (await ctx.startRendering()).getChannelData(0);
}

function runWorker<T>(
  worker: Worker, message: { pcm: Float32Array } & Record<string, unknown>,
  onMessage: (d: { progress?: number; stage?: string }) => void, signal?: AbortSignal,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const end = () => worker.terminate();
    signal?.addEventListener('abort', () => { end(); reject(new DOMException('Cancelado', 'AbortError')); });
    worker.onmessage = ({ data }) => {
      if (data.error) { end(); reject(new Error(data.error)); }
      else if (data.result) { end(); resolve(data.result as T); }
      else onMessage(data);
    };
    worker.onerror = (e) => { end(); reject(new Error(e.message || 'Error al analizar')); };
    worker.postMessage(message, [message.pcm.buffer]);
  });
}

export async function listenToSong(buffer: AudioBuffer, onProgress: (p: number) => void, signal?: AbortSignal) {
  const pcm = await resampleMono(buffer, ANALYSIS_RATE);
  return runWorker<AudioAnalysis>(new AnalyzeWorker(), { pcm, rate: ANALYSIS_RATE }, (d) => onProgress(d.progress ?? 0), signal);
}

export async function transcribeLyrics(
  buffer: AudioBuffer, language: string,
  onProgress: (stage: 'download' | 'listen', p: number) => void, signal?: AbortSignal,
) {
  const pcm = await resampleMono(buffer, 16000);
  const { default: LyricsWorker } = await import('./lyrics.worker?worker');
  return runWorker<ChartWord[]>(new LyricsWorker(), { pcm, language },
    (d) => onProgress(d.stage as 'download' | 'listen', d.progress ?? 0), signal);
}
