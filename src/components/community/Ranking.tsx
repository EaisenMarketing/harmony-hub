import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCommunityRanking, type RankRow } from '@/hooks/useCommunity';
import { LEVELS, POINT_RULES, levelName, levelProgress } from '@/lib/community';
import { cn } from '@/lib/utils';
import { MemberAvatar, memberName } from './MemberAvatar';

/** Mi nivel y cuánto falta para el siguiente. */
export const MyLevel = () => {
  const { data } = useCommunityRanking(null, true);
  const me = data?.me;
  if (!me) return null;
  const { left, percent } = levelProgress(me.total, me.level);
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-4">
        <MemberAvatar name={me.full_name} url={me.avatar_url} level={me.level} />
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight">{levelName(me.level)}</h2>
          <p className="text-sm text-muted-foreground">Nivel {me.level}, {me.total} puntos</p>
        </div>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} aria-label="Avance al siguiente nivel">
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(3, percent)}%` }} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {left > 0 ? `Te faltan ${left} puntos para ${levelName(me.level + 1)}.` : 'Llegaste al nivel más alto.'}
      </p>
    </section>
  );
};

const PERIODS: [string, number | null][] = [['7 días', 7], ['30 días', 30], ['Siempre', null]];

const Row = ({ row, mine }: { row: RankRow; mine: boolean }) => (
  <li className={cn('flex items-center gap-3 rounded-lg px-2 py-2', mine && 'bg-primary/10')}>
    <span className={cn('w-6 shrink-0 text-center font-bold tabular-nums', row.place && row.place <= 3 ? 'text-primary' : 'text-muted-foreground')}>{row.place ?? '–'}</span>
    <MemberAvatar small name={row.full_name} url={row.avatar_url} level={row.level} />
    <span className="min-w-0 flex-1 truncate font-medium">{mine ? 'Tú' : memberName(row.full_name)}</span>
    <span className="shrink-0 text-sm font-semibold tabular-nums">+{row.points}</span>
  </li>
);

export const Leaderboard = () => {
  const [days, setDays] = useState<number | null>(7);
  const { data, isLoading } = useCommunityRanking(days, true);
  const me = data?.me;
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-bold">Los más activos</h2>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Periodo">
        {PERIODS.map(([label, d]) => (
          <Button key={label} size="sm" variant={days === d ? 'default' : 'ghost'} aria-pressed={days === d} onClick={() => setDays(d)}>{label}</Button>
        ))}
      </div>
      {isLoading ? <p className="mt-4 text-sm text-muted-foreground">Cargando…</p> : !data?.top.length ? (
        <p className="mt-4 text-sm text-muted-foreground">Todavía nadie suma puntos en este periodo. Publica y quedas en primer lugar.</p>
      ) : (
        <ol className="mt-3 space-y-0.5">
          {data.top.map((r) => <Row key={r.user_id} row={r} mine={r.user_id === me?.user_id} />)}
          {me?.place && me.place > 10 && <Row row={me} mine />}
        </ol>
      )}
    </section>
  );
};

export const HowLevelsWork = ({ level }: { level?: number }) => (
  <section className="rounded-xl border border-border bg-card p-5">
    <h2 className="text-lg font-bold">Cómo se sube de nivel</h2>
    <ul className="mt-3 space-y-2 text-sm">
      {POINT_RULES.map(([what, points, limit]) => (
        <li key={what} className="flex justify-between gap-4">
          <span>{what}{limit && <span className="text-muted-foreground"> ({limit})</span>}</span>
          <span className="shrink-0 font-semibold tabular-nums">+{points}</span>
        </li>
      ))}
    </ul>
    <ol className="mt-5 space-y-1.5 text-sm">
      {LEVELS.map((l, i) => (
        <li key={l.name} className={cn('flex justify-between gap-4', i + 1 === level ? 'font-bold text-primary' : 'text-muted-foreground')}>
          <span>{i + 1}. {l.name}</span><span className="tabular-nums">{l.from}</span>
        </li>
      ))}
    </ol>
  </section>
);
