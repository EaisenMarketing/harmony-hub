import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommunityFeed, useCommunityRanking } from '@/hooks/useCommunity';
import { useEntitlement, useHasProPlan } from '@/hooks/useMembership';
import { TAGS, type PostTag } from '@/lib/community';
import { cn } from '@/lib/utils';
import { Composer, type Draft } from './Composer';
import { HowLevelsWork, Leaderboard, MyLevel } from './Ranking';
import { PostCard } from './PostCard';

const IDEAS: (Draft & { label: string })[] = [
  { label: 'Preséntate', title: 'Hola, soy nuevo', content: 'Toco \nEstoy aprendiendo \nMe gustaría tocar ', tag: 'general' },
  { label: 'Cuenta tu avance', title: '', content: 'Esta semana practiqué ', tag: 'progress' },
  { label: 'Haz una pregunta', title: '', content: 'Tengo una duda con ', tag: 'question' },
];

const Locked = () => (
  <div className="rounded-xl border border-primary/30 bg-card px-6 py-10 text-center">
    <Lock className="mx-auto h-8 w-8 text-primary" />
    <h2 className="mt-4 text-2xl font-bold">Comunidad Pro</h2>
    <p className="mx-auto mt-2 max-w-md text-muted-foreground">
      Publica tus avances, comenta los de otros alumnos y sube de nivel. Incluida en los planes Pro y Premium; se activa al terminar tu prueba gratuita.
    </p>
    <Button asChild size="lg" className="mt-6"><Link to="/portal/pagos">Ver planes</Link></Button>
  </div>
);

const Feed = () => {
  const [params] = useSearchParams();
  const focus = params.get('post');
  const [filter, setFilter] = useState<PostTag | 'all'>('all');
  const [sort, setSort] = useState<'new' | 'active' | 'liked'>('new');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [view, setView] = useState<'feed' | 'ranking'>('feed');
  const { data, isLoading, isError, refetch } = useCommunityFeed(true);
  const level = useCommunityRanking(null, true).data?.me?.level;

  const posts = useMemo(() => (data ?? [])
    .filter((p) => filter === 'all' || p.tag === filter || p.id === focus)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned)
      || (sort === 'liked' ? b.likes - a.likes || b.comments - a.comments : 0)
      || (sort === 'active' ? b.lastActivity.localeCompare(a.lastActivity) : 0)
      || b.created_at.localeCompare(a.created_at)), [data, filter, sort, focus]);

  const chip = (on: boolean) => cn('h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card');

  return (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 lg:hidden" role="group" aria-label="Vista">
        {([['feed', 'Conversación'], ['ranking', 'Niveles']] as const).map(([id, label]) => (
          <Button key={id} variant={view === id ? 'default' : 'ghost'} className="h-11" aria-pressed={view === id} onClick={() => setView(id)}>{label}</Button>
        ))}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={cn('min-w-0 space-y-4', view !== 'feed' && 'hidden lg:block')}>
          {draft ? <Composer key={draft.content} draft={draft} onClose={() => setDraft(null)} /> : (
            <button onClick={() => setDraft({ title: '', content: '', tag: 'general' })} className="flex h-14 w-full items-center rounded-xl border border-border bg-card px-4 text-left text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              Escribe algo para la comunidad
            </button>
          )}

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Categorías">
            <button className={chip(filter === 'all')} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Todo</button>
            {TAGS.map((t) => <button key={t.id} className={chip(filter === t.id)} aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>{t.label}</button>)}
          </div>

          {!!data?.length && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Ordenar por
              <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-11 rounded-md border border-input bg-card px-2 text-base text-foreground sm:text-sm">
                <option value="new">más recientes</option>
                <option value="active">última actividad</option>
                <option value="liked">más me gusta</option>
              </select>
            </label>
          )}

          {isLoading ? <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-primary" /> : isError ? (
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <p>No se pudo cargar la comunidad.</p>
              <Button variant="outline" className="mt-4" onClick={() => refetch()}>Reintentar</Button>
            </div>
          ) : !posts.length ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-bold">{filter === 'all' ? 'Abre la conversación' : 'Nada en esta categoría todavía'}</h2>
              <p className="mt-1 text-muted-foreground">Tu primera publicación te da 5 puntos. Estas ideas te ayudan a empezar:</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {IDEAS.map(({ label, ...d }) => <Button key={label} variant="outline" className="h-11" onClick={() => { setDraft(d); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{label}</Button>)}
              </div>
            </div>
          ) : posts.map((p) => <PostCard key={p.id} post={p} focused={p.id === focus} />)}
        </div>

        <aside className={cn('space-y-4', view !== 'ranking' && 'hidden lg:block')}>
          <MyLevel />
          <Leaderboard />
          <HowLevelsWork level={level} />
        </aside>
      </div>
    </>
  );
};

export const CommunitySection = () => {
  const { isLoading } = useEntitlement();
  const hasAccess = useHasProPlan();
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold lg:text-3xl">Comunidad</h1>
        <p className="mt-1 text-muted-foreground">Publica, comenta y sube de nivel con los demás alumnos.</p>
      </header>
      {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : hasAccess ? <Feed /> : <Locked />}
    </div>
  );
};
