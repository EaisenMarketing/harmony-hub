/**
 * Reloj musical: programa los pasos con antelación en el reloj del audio, así el
 * ritmo no se atrasa aunque la pantalla esté ocupada.
 */
export function startLoop(
  ctx: AudioContext,
  /** Duración del paso en segundos (se consulta en cada paso: el tempo puede cambiar tocando). */
  length: (step: number) => number,
  /** Programa el paso; false termina el bucle. */
  onStep: (step: number, at: number) => void | false,
  delay = 0.12,
): () => void {
  let step = 0;
  let next = ctx.currentTime + delay;
  let timer = 0;
  const run = () => {
    // Con la pestaña oculta el navegador despierta el reloj cada segundo: se adelanta más.
    const ahead = document.hidden ? 1.4 : 0.22;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.02;
    while (next < ctx.currentTime + ahead) {
      if (onStep(step, next) === false) { clearInterval(timer); return; }
      next += length(step);
      step++;
    }
  };
  timer = window.setInterval(run, 40);
  run();
  return () => clearInterval(timer);
}
