import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, Minus, Play, Plus, Square } from 'lucide-react';
import { ChartSheet, DESKTOP_SHEET, PHONE_SHEET, type Clef } from '@/components/chart/ChartSheet';
import { PublicLayout } from '@/components/public/PublicLayout';
import { useIsMobile } from '@/hooks/use-mobile';
import { soundingKey } from '@/lib/chart/model';
import { keyName } from '@/lib/chart/theory';
import { useChartPlayer } from '@/lib/chart/useChartPlayer';
import { Seo } from '@/lib/seo';
import { DEMO_CHART, DEMO_TABS } from '@/lib/teacher-demo';
import { TEACHER_PLANS, TEACHER_PLAN_COMMON } from '@/lib/teacher-plans';
import { cn } from '@/lib/utils';

const ScoreViewer = lazy(() => import('@/components/score/ScoreViewer').then((m) => ({ default: m.ScoreViewer })));

const SIGNUP = '/auth?mode=signup&next=/estudio';
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950';
const primary = `inline-flex min-h-12 items-center justify-center rounded-lg bg-indigo-500 px-6 font-semibold text-white transition-colors hover:bg-indigo-400 ${focus}`;
const quiet = `inline-flex min-h-12 items-center justify-center rounded-lg border border-white/25 px-6 font-semibold text-white transition-colors hover:bg-white/10 ${focus}`;
const h2 = 'text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance';

const STEPS = [
  ['Crea tu estudio', 'Ponle nombre, elige tu instrumento y empieza la prueba. No pedimos tarjeta.'],
  ['Invita a tus alumnos', 'Mándales tu enlace por WhatsApp. Al abrirlo quedan dentro de tu estudio, no en el de otro maestro.'],
  ['Enseña y deja tarea', 'Da clases en vivo, sube lecciones y manda un chart o una partitura para practicar en casa.'],
  ['Mira quién practicó', 'Cada alumno marca lo que hizo y te deja una nota. Llegas a la clase sabiendo por dónde seguir.'],
];

const STUDIO = [
  ['Alumnos', 'La ficha de cada uno, con su nivel, sus tareas y su avance.'],
  ['Cursos', 'Tus lecciones con video y material. Solo las ven tus alumnos.'],
  ['Clases en vivo', 'Prográmalas con tu enlace de Zoom o Meet y avísales a todos.'],
  ['Tareas', 'Con fecha límite y con el chart o la partitura que toca practicar.'],
  ['Prospectos', 'Una página con tu nombre para que te escriban alumnos nuevos, y correos para darles seguimiento.'],
  ['Práctica con IA', 'Coach de práctica, entrenador de oído, generador de acordes y asistente de teoría.'],
];

const FAQ = [
  ['¿Tengo que saber de tecnología?', 'No. Si sabes mandar un enlace por WhatsApp, puedes usarlo. Se abre desde el celular o la computadora, sin instalar nada.'],
  ['¿La IA escribe la tablatura completa desde el audio?', 'No. Del audio obtienes los acordes, las secciones y la letra. La tablatura la escribes tú en el editor, o le pides a la IA un ejercicio y lo corriges.'],
  ['¿Mis alumnos pagan algo a Acorde Live?', 'No. Tu plan cubre el acceso de todos. Lo que cobras por tus clases lo decides tú.'],
  ['¿Qué pasa cuando termina la prueba?', 'No te cobramos nada de forma automática. Tu estudio se pone en pausa hasta que elijas un plan, y tus alumnos y cursos siguen guardados.'],
];

const LiveChart = () => {
  const mobile = useIsMobile();
  const [transpose, setTranspose] = useState(0);
  const [nashville, setNashville] = useState(false);
  const [clef, setClef] = useState<Clef>('treble');
  const doc = useMemo(() => ({ ...DEMO_CHART, transpose, artist: clef === 'bass' ? 'Bajo' : 'Guitarra' }), [transpose, clef]);
  const player = useChartPlayer(doc, null, clef === 'bass' ? 'bass' : 'guitar');
  const { stop } = player;
  useEffect(() => { stop(); }, [transpose, clef, stop]);
  const step = (n: number) => setTranspose((t) => { const v = t + n; return v > 6 ? v - 12 : v < -5 ? v + 12 : v; });
  const tool = 'grid h-11 w-11 place-items-center rounded-md text-slate-700 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500';

  return (
    <figure>
      <div className="overflow-hidden rounded-md bg-white shadow-2xl shadow-black/60 lg:-rotate-1">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
          <div className="flex items-center" role="group" aria-label="Cambiar de tono">
            <button className={tool} onClick={() => step(-1)} aria-label="Bajar medio tono"><Minus className="h-4 w-4" /></button>
            <span className="w-20 text-center text-sm font-semibold text-slate-900" aria-live="polite">Tono {keyName(soundingKey(doc))}</span>
            <button className={tool} onClick={() => step(1)} aria-label="Subir medio tono"><Plus className="h-4 w-4" /></button>
          </div>
          <div className="flex rounded-md bg-slate-200/70 p-1" role="group" aria-label="Instrumento">
            {([['treble', 'Guitarra'], ['bass', 'Bajo']] as const).map(([c, label]) => (
              <button
                key={c} aria-pressed={clef === c} onClick={() => setClef(c)}
                className={cn('h-10 rounded px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500', clef === c ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600')}
              >
                {label}
              </button>
            ))}
          </div>
          <button onClick={player.toggle} className={cn(tool, 'flex w-auto items-center gap-2 px-3 text-sm font-semibold')}>
            {player.playing ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}{player.playing ? 'Detener' : 'Escuchar'}
          </button>
          <button
            aria-pressed={nashville} onClick={() => setNashville((n) => !n)}
            className={cn('h-11 rounded-md px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500', nashville ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-200')}
          >
            Ver en números
          </button>
        </div>
        <ChartSheet doc={doc} version={nashville ? 'nashville' : 'chart'} clef={clef} beat={player.playing ? player.beat : null} size={mobile ? PHONE_SHEET : DESKTOP_SHEET} />
      </div>
      <figcaption className="mt-4 text-sm text-white/60">Pruébalo: cambia el tono y los acordes se reescriben. Elige Bajo y la misma canción sale en clave de fa.</figcaption>
    </figure>
  );
};

const LiveTab = () => {
  const [ins, setIns] = useState<'guitar' | 'bass'>('guitar');
  return (
    <div className="min-w-0 rounded-md bg-white p-4 text-slate-900 shadow-2xl shadow-black/60 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">{DEMO_TABS[ins].title}</p>
        <div className="flex rounded-md bg-slate-100 p-1" role="group" aria-label="Instrumento">
          {(['guitar', 'bass'] as const).map((i) => (
            <button
              key={i} aria-pressed={ins === i} onClick={() => setIns(i)}
              className={cn('h-10 rounded px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500', ins === i ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600')}
            >
              {i === 'guitar' ? 'Guitarra' : 'Bajo'}
            </button>
          ))}
        </div>
      </div>
      {/* Reserva el alto: así el enlace directo a los precios no se descoloca al cargar la tablatura. */}
      <div className="min-h-[600px] sm:min-h-[360px]">
        <Suspense fallback={null}><ScoreViewer key={ins} doc={DEMO_TABS[ins]} perRow={2} /></Suspense>
      </div>
    </div>
  );
};

const StudioPlansPage = () => {
  const { hash } = useLocation();
  const mobile = useIsMobile(); // en celular el chart cambia de alto al detectarlo
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); }, [hash, mobile]);

  return (
    <PublicLayout footerCta={false}>
      <Seo
        title="Tu propia escuela de música en línea — Acorde Live para maestros"
        description="Enseña guitarra, bajo o piano con tu propio estudio: tus alumnos, tus cursos, clases en vivo, tareas, charts y partituras con inteligencia artificial. Desde $39 al mes."
        path="/maestros/planes"
      />

      <div className="mx-auto max-w-6xl space-y-24 px-4 pb-24 pt-8 sm:space-y-32 sm:pt-12">
        <section className="grid items-center gap-12 lg:grid-cols-[5fr_6fr]">
          <div>
            <h1 className="text-4xl font-black leading-[1.05] tracking-tight text-white text-balance sm:text-6xl">Tu propia escuela de música en línea</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/75">
              Si sabes tocar, puedes enseñar aquí. Tú pones las clases y los alumnos. Nosotros, la plataforma y la inteligencia artificial.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={SIGNUP} className={primary}>Crear mi estudio gratis</Link>
              <a href="#planes" className={quiet}>Ver precios</a>
            </div>
            <p className="mt-4 text-sm text-white/60">14 días de prueba, sin tarjeta.</p>
          </div>
          <LiveChart />
        </section>

        <section className="grid gap-10 lg:grid-cols-[4fr_7fr]">
          <h2 className={h2}>De tocar a tener alumnos</h2>
          <ol>
            {STEPS.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] border-t border-white/15 py-6">
                <span className="text-lg font-bold text-indigo-300" aria-hidden>{i + 1}</span>
                <div>
                  <h3 className="text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-1 max-w-prose leading-relaxed text-white/70">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid items-start gap-10 lg:grid-cols-[4fr_7fr]">
          <div>
            <h2 className={h2}>Prepara la clase en minutos</h2>
            <div className="mt-6 space-y-5 leading-relaxed text-white/75">
              <p><strong className="text-white">Sube el audio de una canción</strong> y recibe su chart: acordes, compases, secciones y letra. Corriges lo que quieras y lo guardas en PDF.</p>
              <p><strong className="text-white">Escribe tablatura</strong> de guitarra o de bajo en el editor, o pídele a la IA un ejercicio para el nivel de tu alumno.</p>
              <p><strong className="text-white">Mándalo como tarea.</strong> Tu alumno puede escuchar la partitura más despacio y practicar a su ritmo.</p>
            </div>
          </div>
          <LiveTab />
        </section>

        <section>
          <h2 className={h2}>Todo lo que hay en tu estudio</h2>
          <dl className="mt-10 grid gap-x-12 sm:grid-cols-2">
            {STUDIO.map(([name, text]) => (
              <div key={name} className="border-t border-white/15 py-5">
                <dt className="text-lg font-semibold text-white">{name}</dt>
                <dd className="mt-1 leading-relaxed text-white/70">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid gap-10 lg:grid-cols-[4fr_7fr]">
          <h2 className={h2}>Lo que cobras es tuyo</h2>
          <div className="max-w-prose space-y-5 text-lg leading-relaxed text-white/75">
            <p>Tú pagas un plan mensual a Acorde Live, según cuántos alumnos tengas. A tus alumnos les cobras el precio que tú decidas.</p>
            <p>Hoy les cobras como ya lo haces: efectivo, transferencia o la app que uses. Muy pronto también podrás cobrarles con tarjeta desde tu estudio, directo a tu cuenta.</p>
          </div>
        </section>

        <section id="planes" className="scroll-mt-28">
          <h2 className={h2}>Paga según cuántos alumnos tengas</h2>
          <p className="mt-4 max-w-prose text-lg text-white/70">Todos los planes traen todas las herramientas. Cambias cuando quieras.</p>
          <ul className="mt-6 grid gap-x-12 gap-y-2 text-white/80 sm:grid-cols-2">
            {TEACHER_PLAN_COMMON.map((f) => (
              <li key={f} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-emerald-400" aria-hidden />{f}</li>
            ))}
          </ul>
          <div className="mt-10 divide-y divide-white/15 rounded-xl border border-white/15 md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
            {TEACHER_PLANS.map((p) => (
              <div key={p.id} className={cn('flex flex-col p-6 sm:p-8', p.highlight && 'bg-indigo-500/15')}>
                <h3 className="text-xl font-bold text-white">{p.label}</h3>
                <p className="mt-1 text-white/65">{p.tagline}</p>
                <p className="mt-6 text-white"><span className="text-5xl font-black tracking-tight">${p.price}</span> <span className="text-white/65">USD al mes</span></p>
                <ul className="mb-8 mt-6 space-y-2 text-white/80">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                <Link to={SIGNUP} className={cn('mt-auto', p.highlight ? primary : quiet)}>Probar 14 días gratis</Link>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-10 lg:grid-cols-[4fr_7fr]">
          <h2 className={h2}>Antes de empezar</h2>
          <dl>
            {FAQ.map(([q, a]) => (
              <div key={q} className="border-t border-white/15 py-6">
                <dt className="text-lg font-semibold text-white">{q}</dt>
                <dd className="mt-2 max-w-prose leading-relaxed text-white/70">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-white/15 pt-14">
          <h2 className={h2}>Empieza con tu primer alumno</h2>
          <p className="mt-4 max-w-prose text-lg text-white/70">Crea tu estudio hoy y mándale el enlace antes de su próxima clase.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to={SIGNUP} className={primary}>Crear mi estudio gratis</Link>
            <Link to="/contacto" className={quiet}>Hacer una pregunta</Link>
          </div>
          <p className="mt-10 text-white/60">
            ¿No quieres un estudio propio, sino dar clases a los alumnos de Acorde Live?{' '}
            <Link to="/aplicar-maestro" className={`rounded underline underline-offset-4 text-white hover:text-indigo-200 ${focus}`}>Postúlate como instructor</Link>.
          </p>
        </section>
      </div>
    </PublicLayout>
  );
};

export default StudioPlansPage;
