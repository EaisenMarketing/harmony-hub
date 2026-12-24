import { useEffect, useRef, useState } from 'react';
import logo from '@/assets/logo.webp';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { resolveDestination } from '@/lib/auth-redirect';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ChordPlayer } from '@/components/home/ChordPlayer';
import { WhatYouGet } from '@/components/home/WhatYouGet';
import { Closing, Faq, Hero, Instruments, NextClasses, Plans, Voices, Week } from '@/components/home/HomeSections';
import { PublicTabs } from '@/components/shell/PublicTabs';
import { Seo } from '@/lib/seo';
import '@/components/home/home.css';

/** Con sesión guardada no se enseña la portada: se abre directo su portal. */
const hasSession = () => {
  try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { return false; }
};

const Index = () => {
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const [opening, setOpening] = useState(hasSession);

  // Cada parte entra una vez al llegar a la pantalla.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add('js');
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('[data-in]').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [opening]);

  useEffect(() => {
    let isMounted = true;
    let subscription: { unsubscribe: () => void } | null = null;

    const redirectIfVerified = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !user.email_confirmed_at) return;
      const dest = await resolveDestination(user.id);
      if (isMounted) navigate(dest, { replace: true });
    };

    redirectIfVerified().catch(() => {}).finally(() => { if (isMounted) setOpening(false); });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const user = session?.user;
        if (user && user.email_confirmed_at) {
          redirectIfVerified();
        }
      }
    });
    subscription = data.subscription;

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, [navigate]);

  if (opening) {
    return <div className="flex min-h-screen items-center justify-center bg-black"><img src={logo} alt="Abriendo Acorde Live" className="h-20 w-20 rounded-2xl" /></div>;
  }

  return (
    <div ref={root} className="home min-h-screen">
      <Seo title="Acorde Live | De principiante a músico" description="Escuela de música online en español desde California. Clases en vivo por Zoom de guitarra, bajo, batería, piano y trompeta. Prueba 3 días gratis." />
      <Header />
      <main>
        <Hero />
        <ChordPlayer />
        <WhatYouGet />
        <Week />
        <Instruments />
        <NextClasses />
        <Voices />
        <Plans />
        <Faq />
        <Closing />
      </main>
      <Footer cta={false} />
      <PublicTabs />
    </div>
  );
};

export default Index;
