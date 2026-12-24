/** Motivo real de un error de una función del servidor: viene en el cuerpo de la respuesta. */
export const fnErrorMessage = async (error: unknown, fallback = 'Intenta de nuevo.') => {
  const body = await (error as { context?: Response })?.context?.json?.().catch(() => null);
  return typeof body?.error === 'string' ? body.error : fallback;
};
