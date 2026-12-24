import { Link } from 'react-router-dom';
import { useMyCharts } from '@/hooks/useCharts';
import { useMyScores } from '@/hooks/useScores';
import type { MaterialKind } from '@/lib/homework';

export interface Material { id: string; kind: MaterialKind; title: string }

/** Elige uno de los charts o partituras del maestro para mandarlo como tarea. */
export const MaterialSelect = ({ id, value, onChange }: {
  id: string; value: string; onChange: (m: Material | null) => void;
}) => {
  const charts = useMyCharts();
  const scores = useMyScores();
  const all: Material[] = [
    ...(charts.data ?? []).map((c) => ({ id: c.id, kind: 'chart' as const, title: c.doc.title || 'Chart sin título' })),
    ...(scores.data ?? []).map((s) => ({ id: s.id!, kind: 'score' as const, title: s.title })),
  ];

  if (!all.length) {
    return (
      <p className="text-xs text-muted-foreground">
        {charts.isLoading || scores.isLoading ? 'Cargando tus charts y partituras…'
          : charts.isError || scores.isError ? 'No pudimos cargar tus charts y partituras.' : (
            <>
              Aún no tienes ninguno. Crea un <Link to="/portal/charts" className="underline text-foreground">chart</Link> o
              una <Link to="/portal/partituras" className="underline text-foreground">partitura</Link> y aparecerá aquí.
            </>
          )}
      </p>
    );
  }

  const group = (kind: MaterialKind, label: string) => {
    const items = all.filter((m) => m.kind === kind);
    return items.length > 0 && (
      <optgroup label={label}>{items.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</optgroup>
    );
  };

  return (
    <select
      id={id}
      className="w-full h-10 rounded-md bg-background border border-input px-3 text-sm"
      value={value}
      onChange={(e) => onChange(all.find((m) => m.id === e.target.value) ?? null)}
    >
      <option value="">Ninguno</option>
      {group('chart', 'Mis charts')}
      {group('score', 'Mis partituras')}
    </select>
  );
};
