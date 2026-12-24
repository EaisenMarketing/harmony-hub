import { useEffect, useRef, useState, type ReactNode } from 'react';
import clase from '@/assets/home/clase-en-vivo.webp';
import maestro from '@/assets/hero-musician.webp';
import estudio from '@/assets/producer-studio.webp';

const NOTES = ['Do', 'Do#', 'Re', 'Mib', 'Mi', 'Fa', 'Fa#', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const PARTS: [string, [number, string][]][] = [
  ['Verso', [[0, ''], [7, ''], [9, 'm'], [5, '']]],
  ['Coro', [[5, ''], [7, ''], [0, ''], [9, 'm']]],
];

/** Muestra de un chart con cambio de tono, como el de la plataforma. */
const ChartDemo = () => {
  const [tone, setTone] = useState(0);
  const shift = (n: number) => setTone((t) => (t + n + 12) % 12);
  return (
    <div className="ui violet" data-ui>
      <div className="bar">
        <span>Tu canción</span>
        <div className="tone">
          <button type="button" aria-label="Bajar medio tono" onClick={() => shift(-1)}>−</button>
          <b aria-live="polite">{NOTES[tone]}</b>
          <button type="button" aria-label="Subir medio tono" onClick={() => shift(1)}>+</button>
        </div>
      </div>
      {PARTS.map(([name, chords]) => (
        <div key={name}>
          <div className="part">{name}</div>
          <div className="bars">{chords.map(([n, q], i) => <span key={i}>{NOTES[(n + tone) % 12]}{q}</span>)}</div>
        </div>
      ))}
    </div>
  );
};

const ProgressDemo = () => (
  <div className="ui green" data-ui>
    <div className="bar"><span>Ejemplo de tu progreso</span></div>
    {([['Primeros acordes', 100], ['Ritmo y rasgueo', 60], ['Tu primera canción', 25]] as const).map(([n, v]) => (
      <div className="lesson" key={n}><span>{n}</span><span>{v}%</span><div className="meter"><i style={{ width: `${v}%` }} /></div></div>
    ))}
  </div>
);

const PracticeDemo = () => (
  <div className="ui violet" data-ui>
    <div className="bar"><span>Ejemplo de una práctica</span></div>
    <div className="wave" aria-hidden="true">{[30, 55, 80, 45, 95, 60, 35, 75, 100, 65, 40, 85, 50, 70, 30, 60, 90, 45].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
    <div className="part">Tu maestro respondió</div>
    <p className="reply">Muy bien el ritmo. En el cambio de Sol a Do adelanta el dedo anular y vuelve a grabarlo más lento.</p>
  </div>
);

const CertificateDemo = () => (
  <div className="ui green" data-ui>
    <div className="diploma"><span>Certificado de finalización</span><b>Tu nombre</b><span>por terminar el curso</span><strong>Primeros acordes</strong><span>Acorde Live, California</span></div>
  </div>
);

const photo = (src: string, alt: string, pos = '50% 50%') => <img src={src} alt={alt} loading="lazy" decoding="async" style={{ objectPosition: pos }} />;

const ITEMS: { title: string; text: string; who: string; shot: ReactNode }[] = [
  { title: 'Una clase en vivo cada semana', text: 'Te conectas por Zoom con otros alumnos de tu instrumento. El maestro te ve, te escucha y te corrige en el momento. Si faltas, ves la grabación.', who: 'En todos los planes', shot: photo(clase, 'Alumno de guitarra en una clase en vivo por videollamada', '62% 40%') },
  { title: 'Un maestro que resuelve tus dudas', text: 'Le escribes desde tu portal, adjuntas una foto si hace falta y te responde ahí mismo.', who: 'Pregunta al Maestro, en tu portal', shot: photo(maestro, 'Músico tocando guitarra acústica en un estudio', '52% 50%') },
  { title: 'Mándale tu práctica a tu maestro', text: 'Te grabas tocando, la envías desde tu portal y tu maestro te escribe qué corregir.', who: 'En los planes Pro y Premium', shot: <PracticeDemo /> },
  { title: 'Material para repetir a tu ritmo', text: 'Lecciones en video y material de tu instrumento, disponibles a cualquier hora del día.', who: 'En todos los planes', shot: photo(estudio, 'Guitarrista practicando de noche en un estudio', '72% 50%') },
  { title: 'Tus canciones con sus acordes', text: 'Sube una canción y Acorde AI te entrega un chart con acordes y secciones. Cambia el tono y pruébalo aquí.', who: 'Herramientas de Acorde AI según tu plan', shot: <ChartDemo /> },
  { title: 'Un avance que puedes ver', text: 'Cada lección terminada suma. En tu portal ves tus lecciones, tus horas de práctica y los días que llevas seguidos.', who: 'En todos los planes', shot: <ProgressDemo /> },
  { title: 'Un certificado al terminar', text: 'Completas todas las lecciones de un curso y recibes tu certificado digital para descargar y compartir.', who: 'En todos los planes', shot: <CertificateDemo /> },
];

export function WhatYouGet() {
  const [on, setOn] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setOn(Number((e.target as HTMLElement).dataset.n)); }), { rootMargin: '-49% 0px -49% 0px' });
    list.current?.querySelectorAll('.item').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <section id="recibes" className="get wrap" aria-labelledby="recibes-t">
      <h2 id="recibes-t" data-in>Todo esto recibes</h2>
      <div className="grid">
        <div ref={list}>
          {ITEMS.map((it, n) => (
            <article key={it.title} className={`item${on === n ? ' on' : ''}`} data-n={n}>
              <div className="own" data-in>{it.shot}</div>
              <h3>{it.title}</h3><p>{it.text}</p><p className="who">{it.who}</p>
            </article>
          ))}
        </div>
        <div>
          <div className="frame">
            {ITEMS.map((it, n) => <div key={it.title} className={`shot${on === n ? ' on' : ''}`} {...(on === n ? {} : { inert: '' })}>{it.shot}</div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
