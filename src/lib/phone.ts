/** Enlace de WhatsApp. Un número de 10 dígitos sin lada se toma como de Estados Unidos (+1). */
export const whatsappUrl = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits.length === 10 ? `1${digits}` : digits}`;
};
