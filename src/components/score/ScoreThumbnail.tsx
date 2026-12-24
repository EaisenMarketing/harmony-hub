import { ScoreCanvas } from '@/components/score/ScoreCanvas';
import type { ScoreDoc } from '@/lib/score/model';

/** Vista previa tipo "hoja de papel". La partitura se ajusta sola al ancho de la hoja. */
export const ScoreThumbnail = ({ doc }: { doc: ScoreDoc }) => (
  <div
    className="relative w-full overflow-hidden bg-white"
    style={{ aspectRatio: '500 / 660', ['--score-ink' as string]: '#1a1a1a', ['--score-paper' as string]: '0 0% 100%' }}
  >
    <div className="absolute inset-0 pt-4">
      <p className="px-3 text-xs font-semibold text-neutral-600 text-center truncate">{doc.title}</p>
      <ScoreCanvas doc={doc} measuresPerRow={1} />
    </div>
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
  </div>
);

export default ScoreThumbnail;
