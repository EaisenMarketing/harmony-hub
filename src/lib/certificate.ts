import logo from '@/assets/logo.webp';

export interface CertificateData {
  student_name: string;
  course_title: string;
  issued_at: string;
  verification_code: string;
}

export const certificateUrl = (code: string) => `https://www.acordelive.com/certificado/${code}`;
export const certificateDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

// A4 horizontal a 200 puntos por pulgada.
const W = 2339, H = 1654, PANEL = 700, LEFT = 150, TEXT = W - PANEL - LEFT * 2;

let font: Promise<unknown> | undefined;
const loadFont = () => (font ??= new FontFace('Archivo', "url('/fonts/archivo.woff2')", { weight: '100 900', stretch: '62% 125%' })
  .load().then((f) => document.fonts.add(f)).catch(() => undefined));

const loadLogo = () => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = logo;
});

/** Escribe un texto en dos líneas como máximo, reduciendo la letra hasta que quepa. Devuelve dónde termina. */
const fit = (c: CanvasRenderingContext2D, text: string, y: number, max: number, weight: number) => {
  for (let size = max; ; size -= 4) {
    c.font = `${weight} ${size}px Archivo, Helvetica, Arial, sans-serif`;
    const lines = [''];
    for (const word of text.split(' ')) {
      const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
      if (c.measureText(next).width <= TEXT || !lines[lines.length - 1]) lines[lines.length - 1] = next;
      else lines.push(word);
    }
    if ((lines.length <= 2 && lines.every((l) => c.measureText(l).width <= TEXT)) || size <= 36) {
      lines.forEach((l, i) => c.fillText(l, LEFT, y + size * (0.8 + i * 1.04)));
      return y + size * (0.8 + (lines.length - 1) * 1.04);
    }
  }
};

export const drawCertificate = async (cert: CertificateData) => {
  const [mark] = await Promise.all([loadLogo(), loadFont()]);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#000';
  c.fillRect(W - PANEL, 0, PANEL, H);
  // El dibujo del logo ocupa el centro de la imagen: se recorta para que llene la franja.
  c.drawImage(mark, 215, 265, 630, 430, W - PANEL + 35, H / 2 - 215, 630, 430);

  const small = (weight = 400) => { c.font = `${weight} 40px Archivo, Helvetica, Arial, sans-serif`; };
  c.fillStyle = '#6a2cb5';
  c.font = '700 48px Archivo, Helvetica, Arial, sans-serif';
  c.fillText('Certificado de finalización', LEFT, 230);
  c.fillStyle = '#000';
  const afterName = fit(c, cert.student_name, 400, 168, 800);
  small();
  c.fillText('completó el curso', LEFT, afterName + 130);
  const afterCourse = fit(c, cert.course_title, afterName + 185, 92, 700);
  small();
  c.fillText(`Terminado el ${certificateDate(cert.issued_at)}`, LEFT, afterCourse + 110);

  small(700);
  c.fillText('Acorde Live, escuela de música online', LEFT, H - 230);
  c.font = '400 32px Archivo, Helvetica, Arial, sans-serif';
  c.fillText(`Comprueba este certificado en acordelive.com/certificado/${cert.verification_code}`, LEFT, H - 170);
  c.fillStyle = '#555';
  c.fillText('Documento digital de Acorde Live. No es un título con validez oficial.', LEFT, H - 120);
  return canvas;
};

export const downloadCertificate = async (cert: CertificateData) => {
  const [canvas, { jsPDF }] = await Promise.all([drawCertificate(cert), import('jspdf')]);
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  pdf.setProperties({ title: `Certificado de ${cert.student_name}`, subject: cert.course_title, author: 'Acorde Live' });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 297, 210);
  const file = cert.course_title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  pdf.save(`certificado-${file || 'acorde-live'}.pdf`);
};
