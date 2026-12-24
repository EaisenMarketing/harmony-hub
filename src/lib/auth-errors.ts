/** Mensajes de entrada y registro en español claro. */
export const authErrorMessage = (message = '') => {
  if (/already registered/i.test(message)) return 'Ese correo ya tiene cuenta. Inicia sesión.';
  if (/invalid login/i.test(message)) return 'El correo o la contraseña no coinciden.';
  if (/not confirmed/i.test(message)) return 'Falta confirmar tu correo. Abre el enlace que te enviamos.';
  if (/rate limit|security purposes/i.test(message)) return 'Espera un minuto antes de volver a intentarlo.';
  if (/password/i.test(message)) return 'La contraseña no cumple los requisitos: usa al menos 6 caracteres.';
  return 'No pudimos continuar. Revisa tu conexión e intenta de nuevo.';
};
