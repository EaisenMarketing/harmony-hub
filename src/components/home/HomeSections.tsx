import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { instrumentLabel } from '@/lib/instruments';
import { formatClassSchedule } from '@/lib/schedule';
import { MEMBERSHIP_PLANS, TRIAL_DAYS, TRIAL_DISCLAIMER } from '@/lib/membership';
import clase from '@/assets/home/clase-en-vivo.webp';
import estudio from '@/assets/producer-studio.webp';
import musico from '@/assets/hero-musician.webp';
import guitarra from '@/assets/guitar-card.webp';
import bateria from '@/assets/drums-card.webp';
import piano from '@/assets/piano-card.webp';

const at = (i: number) => ({ '--i': i }) as CSSProperties;

export const Hero = () => (
  <section className="hero" aria-labelledby="hero-t">
    <div className="wrap">
      <h1 id="hero-t">
        <span className="line">Aprende a tocar<span className="slot"><img src={musico} alt="" width="1920" height="1080" /></span></span>
        <span className="line">con maestros en vivo</span>
      </h1>
      <div className="under">
        <p>Escuela de música online en español: clases por Zoom, un maestro que te corrige y herramientas para practicar.</p>
        <div className="act">
          <Link to="/empezar" className="btn-home">Empezar {TRIAL_DAYS} días gratis</Link>
          <small>Sin tarjeta y sin cobros automáticos</small>
        </div>
      </div>
    </div>
    <div className="stage"><img src={clase} alt="Alumno de Acorde Live tomando una clase de guitarra en vivo desde su casa" width="1600" height="1067" fetchPriority="high" /></div>
  </section>
);

const WEEK = [
  ['Clase en vivo', 'Te conectas por Zoom y tocas con tu grupo y tu maestro.'],
  ['Practicas', 'Repasas con tus lecciones, el metrónomo y el afinador.'],
  ['Te grabas', 'Acorde AI te escucha y te dice qué mejorar.'],
  ['Preguntas', 'Tu maestro responde tus dudas antes de la siguiente clase.'],
];

export const Week = () => (
  <section className="week wrap" aria-labelledby="semana-t">
    <h2 id="semana-t" data-in>Así es tu semana</h2>
    <ol>
      {WEEK.map(([t, d], i) => (
        <li key={t} data-in style={at(i)}>{i === 0 && <img src={clase} alt="" loading="lazy" decoding="async" />}<h3>{t}</h3><p>{d}</p></li>
      ))}
    </ol>
    <p style={{ marginTop: '1.25rem', color: 'var(--soft)' }}>Las herramientas de Acorde AI dependen de tu plan.</p>
  </section>
);

const INSTRUMENTS: { name: string; img?: string; tone?: string; pos?: string }[] = [
  { name: 'Guitarra acústica', img: guitarra, tone: 'dark' },
  { name: 'Batería', img: bateria, tone: 'dark aside', pos: '50% 62%' },
  { name: 'Bajo', tone: 'c-green' },
  { name: 'Trompeta', tone: 'c-violet' },
  { name: 'Piano', img: piano, tone: 'dark aside', pos: '50% 45%' },
  { name: 'Guitarra eléctrica', tone: 'c-white' },
];

export const Instruments = () => (
  <section className="inst wrap" aria-labelledby="inst-t">
    <h2 id="inst-t" data-in>Elige tu instrumento</h2>
    <div className="mosaic">
      {INSTRUMENTS.map((x, i) => (
        <Link key={x.name} to="/cursos" className={x.tone} data-in style={at(i % 3)}>
          {x.img && <img src={x.img} alt="" loading="lazy" decoding="async" style={{ objectPosition: x.pos }} />}
          <h3>{x.name}</h3>
        </Link>
      ))}
    </div>
  </section>
);

interface LiveClass { id: string; title: string; instrument: string | null; scheduled_at: string; duration_minutes: number | null }

/** Solo aparece cuando hay clases publicadas. */
export const NextClasses = () => {
  const [classes, setClasses] = useState<LiveClass[]>([]);
  useEffect(() => {
    let mounted = true;
    supabase.from('live_classes').select('id,title,instrument,scheduled_at,duration_minutes')
      .gte('scheduled_at', new Date().toISOString()).order('scheduled_at', { ascending: true }).limit(4)
      .then(({ data }) => { if (mounted) setClasses((data ?? []) as LiveClass[]); });
    return () => { mounted = false; };
  }, []);
  if (!classes.length) return null;
  return (
    <section className="next wrap" aria-labelledby="next-t">
      <h2 id="next-t">Próximas clases</h2>
      <ul>
        {classes.map((c) => (
          <li key={c.id}><Link to="/clases-en-vivo"><h3>{c.title}</h3><span>{formatClassSchedule(c.scheduled_at)}{c.duration_minutes ? `, ${c.duration_minutes} min` : ''}</span><span>{instrumentLabel(c.instrument)}</span></Link></li>
        ))}
      </ul>
    </section>
  );
};

interface Voice { id: string; author_name: string; role_or_instrument: string | null; quote: string }

/** Solo aparece cuando hay testimonios aprobados. */
export const Voices = () => {
  const [items, setItems] = useState<Voice[]>([]);
  useEffect(() => {
    let mounted = true;
    supabase.from('testimonials').select('id, author_name, role_or_instrument, quote').eq('is_approved', true)
      .order('sort_order', { ascending: true }).limit(6).then(({ data }) => { if (mounted) setItems(data ?? []); });
    return () => { mounted = false; };
  }, []);
  if (!items.length) return null;
  return (
    <section className="voices wrap" aria-labelledby="voces-t">
      <h2 id="voces-t">Lo que dicen los alumnos</h2>
      <div className="row">{items.map((t) => <figure key={t.id}><blockquote>“{t.quote}”</blockquote><figcaption>{t.author_name}{t.role_or_instrument ? `, ${t.role_or_instrument}` : ''}</figcaption></figure>)}</div>
    </section>
  );
};

export const Plans = () => (
  <section id="precios" className="plans on-green" aria-labelledby="planes-t">
    <div className="wrap">
      <div className="top"><h2 id="planes-t" data-in>Elige tu plan</h2><p data-in style={at(1)}>Los tres incluyen un instrumento, tu clase en vivo semanal y {TRIAL_DAYS} días de prueba.</p></div>
      <div className="cols">
        {MEMBERSHIP_PLANS.map((p, i) => (
          <article key={p.key} className={`plan${p.popular ? ' pop' : ''}`}>
            <div data-in style={at(i)}>
              <h3>{p.name}</h3>
              <div className="price">${p.priceUsd}</div>
              <p>USD al mes. {p.tagline}</p>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
            <Link to={`/empezar?plan=${p.key}`} className="btn-home dark" style={{ marginTop: 'auto' }}>Empezar con {p.name}</Link>
          </article>
        ))}
      </div>
      <p className="note">{TRIAL_DISCLAIMER}</p>
    </div>
  </section>
);

const FAQS = [
  ['¿Necesito experiencia previa para tomar los cursos?', 'No, tenemos cursos diseñados para todos los niveles. Nuestro programa de nivel básico está pensado para principiantes absolutos, donde aprenderás desde cómo sostener tu instrumento hasta tocar tus primeras canciones.'],
  ['¿Las clases en vivo quedan grabadas?', 'Sí, todas las clases en vivo por Zoom quedan grabadas y disponibles en tu cuenta dentro de las 24 horas siguientes. Podrás verlas las veces que quieras durante tu suscripción activa.'],
  ['¿Puedo cancelar mi suscripción cuando quiera?', 'Absolutamente. No hay contratos ni compromisos a largo plazo. Puedes cancelar tu suscripción en cualquier momento desde tu panel de cuenta.'],
  ['¿En qué horario son las clases en vivo?', 'La escuela opera desde Estados Unidos, así que los horarios se publican en hora del Este (ET). En tu panel y en el calendario cada clase se convierte automáticamente a la zona horaria de tu país o estado (Ciudad de México, Bogotá, Los Ángeles, etc.).'],
  ['¿Recibo certificado al completar un curso?', 'Sí. Al completar un curso recibes un certificado digital de finalización de Acorde Live, que puedes compartir en redes sociales. No es un título con validez oficial.'],
];

export const Faq = () => (
  <section id="faq" className="faq" aria-labelledby="faq-t">
    <div className="wrap grid">
      <div className="side">
        <h2 id="faq-t" data-in>Preguntas y respuestas</h2>
        <p data-in style={at(1)}>¿Te quedó una duda? Escríbenos y te contestamos.</p>
        <a href="mailto:hola@acordelive.com" className="btn-home" data-in style={at(2)}>hola@acordelive.com</a>
      </div>
      <div>{FAQS.map(([q, a], i) => <div key={q} data-in style={at(i)}><details name="faq" open={i === 0}><summary>{q}<i /></summary><p>{a}</p></details></div>)}</div>
    </div>
  </section>
);

export const Closing = () => (
  <section className="close" aria-labelledby="cierre-t">
    <img src={estudio} alt="" loading="lazy" decoding="async" />
    <div className="wrap"><h2 id="cierre-t" data-in>Empieza a tocar</h2><Link to="/empezar" className="btn-home" data-in style={at(1)}>Probar {TRIAL_DAYS} días gratis</Link></div>
  </section>
);
