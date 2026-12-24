import { BookOpen, CircleHelp, GraduationCap, Home, Info, LogIn, Mail, Presentation, Sparkles, Tag, Video } from 'lucide-react';
import { AppTabs } from './AppTabs';
import { SheetAction } from './SheetAction';

const tabs = [
  { name: 'Inicio', href: '/', icon: Home },
  { name: 'Cursos', href: '/cursos', icon: BookOpen },
  { name: 'En vivo', href: '/clases-en-vivo', icon: Video },
  { name: 'Planes', href: '/precios', icon: Tag },
];
const more = [
  { name: 'Maestros', href: '/maestros', icon: GraduationCap },
  { name: 'Para maestros', href: '/maestros/planes', icon: Presentation },
  { name: 'Preguntas', href: '/preguntas-frecuentes', icon: CircleHelp },
  { name: 'Contacto', href: '/contacto', icon: Mail },
  { name: 'Nosotros', href: '/nosotros', icon: Info },
];

/** Navegación de las páginas públicas en el teléfono. */
export const PublicTabs = () => (
  <AppTabs
    tabs={tabs}
    more={more}
    className="lg:hidden"
    actions={(close) => (
      <>
        <SheetAction icon={LogIn} to="/auth" onClick={close}>Entrar a mi cuenta</SheetAction>
        <SheetAction icon={Sparkles} to="/empezar" onClick={close}>Empezar la prueba gratis</SheetAction>
      </>
    )}
  />
);
