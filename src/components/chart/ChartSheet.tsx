import { memo, useMemo } from 'react';
import { buildBars, soundingKey, type Bar, type ChartDoc, type ChartVersion } from '@/lib/chart/model';
import { chordLabel, keyFifths, keyName, nashvilleLabel } from '@/lib/chart/theory';

export type Clef = 'treble' | 'bass';

// Glifos SMuFL de Bravura (la misma fuente del creador de partituras).
const GLYPH = { treble: '\uE050', bass: '\uE062', sharp: '\uE262', flat: '\uE260' };
const digit = (n: number) => [...String(n)].map((c) => String.fromCharCode(0xe080 + Number(c))).join('');

const SPACE = 7; // distancia entre líneas del pentagrama
const SHARP_POS: Record<Clef, number[]> = { treble: [0, 3, -1, 2, 5, 1, 4], bass: [2, 5, 1, 4, 7, 3, 6] };
const FLAT_POS: Record<Clef, number[]> = { treble: [4, 1, 5, 2, 6, 3, 7], bass: [6, 3, 7, 4, 8, 5, 9] };

const INK = '#111827';
const SOFT = '#5b6474';
const TAG = '#e0e7ff';
const TAG_INK = '#3730a3';
const CURSOR = '#6366f1';

export interface SheetSize { width: number; perRow: number }
export const DESKTOP_SHEET: SheetSize = { width: 860, perRow: 4 };
export const PHONE_SHEET: SheetSize = { width: 440, perRow: 2 };
const PAGE_H = Math.round((860 * 11) / 8.5);
const MARGIN = 30;
const HEADER_H = 104;

interface Row { bars: Bar[]; section?: string; y: number; h: number; staffY: number }
interface Page { rows: Row[]; height: number }

/** Una sección siempre empieza línea nueva, como en un chart escrito a mano. */
function layout(doc: ChartDoc, version: ChartVersion, size: SheetSize, paged: boolean): Page[] {
  const groups: { bars: Bar[]; section?: string }[] = [];
  for (const bar of buildBars(doc)) {
    const last = groups[groups.length - 1];
    if (!last || bar.section || last.bars.length === size.perRow) groups.push({ bars: [bar], section: bar.section });
    else last.bars.push(bar);
  }
  const pages: Page[] = [];
  let page: Page = { rows: [], height: 0 };
  let y = HEADER_H;
  for (const g of groups) {
    const top = g.section ? 24 : 4;
    const lyric = version === 'vocal' && g.bars.some((b) => b.words.length) ? 24 : 0;
    const h = top + 22 + SPACE * 4 + 16 + lyric;
    if (paged && y + h > PAGE_H - 28 && page.rows.length) {
      page.height = PAGE_H;
      pages.push(page);
      page = { rows: [], height: 0 };
      y = 40;
    }
    page.rows.push({ ...g, y, h, staffY: y + top + 22 });
    y += h;
  }
  page.height = paged ? PAGE_H : y + 24;
  pages.push(page);
  return pages;
}

interface Props {
  doc: ChartDoc;
  version: ChartVersion;
  clef?: Clef;
  size?: SheetSize;
  paged?: boolean;
  beat?: number | null;
  selectedBeat?: number | null;
  onBeat?: (beat: number, bar: Bar) => void;
}

/** Reparte las palabras sin que se pisen dentro del compás. */
function placeWords(words: { text: string; x: number }[], from: number, to: number) {
  const width = (t: string, s: number) => t.length * s * 0.52 + s * 0.6;
  const need = words.reduce((a, w) => a + width(w.text, 11), 0);
  const size = Math.max(6, Math.min(11, (11 * (to - from)) / Math.max(1, need)));
  let x = from;
  const out = words.map((w) => { const at = Math.max(x, w.x); x = at + width(w.text, size); return { ...w, x: at, w: width(w.text, size) }; });
  let limit = to;
  for (let i = out.length - 1; i >= 0; i--) { out[i].x = Math.min(out[i].x, limit - out[i].w); limit = out[i].x; }
  return { out, size };
}

export const ChartSheet = memo(function ChartSheet({
  doc, version, clef = 'treble', size = DESKTOP_SHEET, paged = false, beat = null, selectedBeat = null, onBeat,
}: Props) {
  const pages = useMemo(() => layout(doc, version, size, paged), [doc, version, size, paged]);
  const key = soundingKey(doc);
  const fifths = keyFifths(key);
  const nash = version === 'nashville';
  const label = version === 'vocal' ? 'Chart vocal' : nash ? 'Chart Nashville' : 'Chart';
  const right = size.width - MARGIN;
  const small = size.width < 600;

  return (
    <>
      {pages.map((page, pi) => (
        <svg
          key={pi} data-chart-page={pi + 1} viewBox={`0 0 ${size.width} ${page.height}`} width={size.width} height={page.height}
          style={{ display: 'block', width: '100%', height: 'auto' }} xmlns="http://www.w3.org/2000/svg"
          fontFamily="Helvetica, Arial, sans-serif" role="img" aria-label={`${label} de ${doc.title}, página ${pi + 1}`}
        >
          <rect width={size.width} height={page.height} fill="#ffffff" />
          {pi === 0 && (
            <g>
              <text x={MARGIN} y={30} fontSize={10} fill={SOFT}>{label}</text>
              <text x={small ? MARGIN : size.width / 2} y={small ? 56 : 48} fontSize={small ? 18 : 24} fill={INK} textAnchor={small ? 'start' : 'middle'}>
                {doc.title.length > (small ? 30 : 46) ? `${doc.title.slice(0, small ? 29 : 45)}…` : doc.title}
              </text>
              <text x={small ? MARGIN : size.width / 2} y={small ? 74 : 68} fontSize={11} fill={SOFT} textAnchor={small ? 'start' : 'middle'}>{doc.artist}</text>
              <rect x={right - 78} y={20} width={78} height={42} fill="none" stroke={INK} strokeWidth={0.8} />
              <text x={right - 39} y={37} fontSize={11} fontWeight={700} textAnchor="middle" fill={INK}>Tono {keyName(key)}</text>
              <text x={right - 39} y={53} fontSize={10.5} textAnchor="middle" fill={INK}>{doc.tempo} BPM</text>
            </g>
          )}

          {page.rows.map((row, ri) => {
            const y = row.staffY;
            const bottom = y + SPACE * 4;
            const firstOfAll = pi === 0 && ri === 0;
            const accidentals = nash ? [] : (fifths > 0 ? SHARP_POS : FLAT_POS)[clef].slice(0, Math.abs(fifths));
            const signatureX = MARGIN + 28 + accidentals.length * 7;
            const startX = (nash ? MARGIN + 6 : signatureX + 4) + (firstOfAll ? 20 : 0);
            // Una línea a medias no se estira: conserva el ancho de compás.
            const barW = (right - startX) / size.perRow;
            const endX = startX + barW * row.bars.length;
            return (
              <g key={ri}>
                {row.section && (
                  <g>
                    <rect x={MARGIN} y={row.y + 2} width={row.section.length * 7.2 + 14} height={16} rx={3} fill={TAG} />
                    <text x={MARGIN + 7} y={row.y + 13.5} fontSize={10} fontWeight={700} letterSpacing={0.4} fill={TAG_INK}>{row.section.toUpperCase()}</text>
                  </g>
                )}
                {[0, 1, 2, 3, 4].map((l) => (
                  <line key={l} x1={MARGIN} x2={endX} y1={y + l * SPACE} y2={y + l * SPACE} stroke={INK} strokeWidth={0.6} />
                ))}
                <line x1={MARGIN} x2={MARGIN} y1={y} y2={bottom} stroke={INK} strokeWidth={0.8} />
                {!nash && (
                  <text x={MARGIN + 4} y={clef === 'treble' ? y + SPACE * 3 : y + SPACE} fontFamily="Bravura" fontSize={SPACE * 4} fill={INK}>{GLYPH[clef]}</text>
                )}
                {accidentals.map((p, i) => (
                  <text key={i} x={MARGIN + 26 + i * 7} y={y + (p * SPACE) / 2} fontFamily="Bravura" fontSize={SPACE * 4} fill={INK}>
                    {fifths > 0 ? GLYPH.sharp : GLYPH.flat}
                  </text>
                ))}
                {firstOfAll && (
                  <g fontFamily="Bravura" fontSize={SPACE * 4} fill={INK} textAnchor="middle">
                    <text x={startX - 10} y={y + SPACE}>{digit(doc.meter)}</text>
                    <text x={startX - 10} y={y + SPACE * 3}>{digit(doc.meter === 6 ? 8 : 4)}</text>
                  </g>
                )}

                {row.bars.map((bar, bi) => {
                  const x0 = startX + bi * barW;
                  const inner = barW - 12;
                  const cell = inner / doc.meter;
                  const at = (pos: number) => x0 + 8 + pos * cell;
                  const last = bar.firstBeat + doc.meter >= doc.beats.length;
                  const lyrics = version === 'vocal'
                    ? placeWords(bar.words.map((w) => ({ text: w.text, x: at(w.pos) })), x0 + 4, x0 + barW - 2) : null;
                  return (
                    <g key={bar.index}>
                      {last && <line x1={x0 + barW - 3.5} x2={x0 + barW - 3.5} y1={y} y2={bottom} stroke={INK} strokeWidth={0.8} />}
                      <line x1={x0 + barW} x2={x0 + barW} y1={y} y2={bottom} stroke={INK} strokeWidth={last ? 2.2 : 0.8} />
                      {Array.from({ length: doc.meter }, (_, pos) => {
                        const b = bar.firstBeat + pos;
                        const real = b >= 0 && b < doc.beats.length;
                        const x = at(pos);
                        return (
                          <g key={pos}>
                            {real && b === beat && <rect x={x - 5} y={y - 5} width={Math.max(16, cell - 2)} height={SPACE * 4 + 10} rx={3} fill={CURSOR} opacity={0.32} />}
                            {real && b === selectedBeat && <rect x={x - 5} y={y - 21} width={Math.max(16, cell - 2)} height={SPACE * 4 + 26} rx={3} fill="none" stroke={CURSOR} strokeWidth={1.4} />}
                            {real && (
                              <g stroke={INK}>
                                <line x1={x} y1={y + SPACE * 3} x2={x + 8} y2={y + SPACE} strokeWidth={2.4} />
                                <line x1={x} y1={y + SPACE * 3} x2={x} y2={y + SPACE * 5.2} strokeWidth={0.8} />
                              </g>
                            )}
                          </g>
                        );
                      })}
                      {bar.chords.map((c, ci) => {
                        const text = nash ? nashvilleLabel(c.value, key) : chordLabel(c.value, key);
                        const room = ((bar.chords[ci + 1]?.pos ?? doc.meter) - c.pos) * cell - 3;
                        const fs = Math.max(8, Math.min(13.5, room / (text.length * 0.6)));
                        return <text key={ci} x={at(c.pos) - 2} y={y - 8} fontSize={fs} fontWeight={700} fill={INK}>{text}</text>;
                      })}
                      {lyrics?.out.map((w, wi) => (
                        <text key={wi} x={w.x} y={bottom + 28} fontSize={lyrics.size} fill="#374151">{w.text}</text>
                      ))}
                      {onBeat && Array.from({ length: doc.meter }, (_, pos) => {
                        const b = bar.firstBeat + pos;
                        if (b < 0 || b >= doc.beats.length) return null;
                        return (
                          <rect
                            key={pos} data-beat={b} x={at(pos) - 6} y={y - 22} width={cell} height={row.h - (y - row.y) + 18}
                            fill="transparent" style={{ cursor: 'pointer' }} onClick={() => onBeat(b, bar)}
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {paged && (
            <text x={size.width / 2} y={page.height - 14} fontSize={9} textAnchor="middle" fill={SOFT}>
              acordelive.com · {pi + 1}/{pages.length}
            </text>
          )}
        </svg>
      ))}
    </>
  );
});
