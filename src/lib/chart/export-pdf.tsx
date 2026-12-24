import type { ChartDoc, ChartVersion } from './model';
import { ChartSheet, DESKTOP_SHEET, type Clef } from '@/components/chart/ChartSheet';

const toDataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
};

/** Dibuja cada página SVG en un canvas (con la fuente musical incrustada) y arma el PDF. */
export async function exportChartPdf(doc: ChartDoc, version: ChartVersion, clef: Clef) {
  const [{ renderToStaticMarkup }, { default: JsPDF }, font] = await Promise.all([
    import('react-dom/server'), import('jspdf'), toDataUrl('/fonts/bravura.woff2'),
  ]);
  const html = renderToStaticMarkup(<ChartSheet doc={doc} version={version} clef={clef} size={DESKTOP_SHEET} paged />);
  const pages = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
  const pdf = new JsPDF({ unit: 'pt', format: 'letter', compress: true });

  for (const [i, raw] of pages.entries()) {
    const [, w, h] = raw.match(/viewBox="0 0 (\d+) (\d+)"/)!.map(Number);
    const svg = raw.replace(/(<svg[^>]*>)/, `$1<style>@font-face{font-family:Bravura;src:url(${font})}</style>`);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w * 2.5;
    canvas.height = h * 2.5;
    const ctx = canvas.getContext('2d')!;
    // Safari pinta la fuente incrustada solo en el segundo dibujado.
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    await new Promise((r) => setTimeout(r, 60));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (i) pdf.addPage();
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 612, 792);
  }
  pdf.save(`${doc.title.replace(/[\\/:*?"<>|]/g, '')} - ${version}.pdf`);
}
