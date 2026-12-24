import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isNavActive, type NavItem } from './nav';

const MoreSheet = lazy(() => import('./MoreSheet'));

interface Props {
  /** Hasta cuatro secciones fijas. */
  tabs: NavItem[];
  /** El resto, dentro de "Más". */
  more: NavItem[];
  /** Acciones de cuenta al pie de "Más". Recibe la función que cierra la hoja. */
  actions?: (close: () => void) => ReactNode;
  className?: string;
}

const tab = 'flex h-14 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium leading-none transition-colors duration-100';

/** Barra de abajo del teléfono, igual en la escuela, el portal y los paneles. */
export const AppTabs = ({ tabs, more, actions, className }: Props) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const inMore = !tabs.some((t) => isNavActive(pathname, t.href)) && more.some((t) => isNavActive(pathname, t.href));

  return (
    <>
      <nav aria-label="Principal" className={cn('app-tabs fixed inset-x-0 bottom-0 z-40 bg-[#161616]', className)}>
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map((t) => {
            const on = isNavActive(pathname, t.href);
            return (
              <li key={t.href}>
                <Link to={t.href} aria-current={on ? 'page' : undefined} className={cn(tab, on ? 'text-[#7ce38b]' : 'text-white/70 active:text-white')}>
                  <t.icon className="h-6 w-6" strokeWidth={on ? 2.4 : 1.8} />
                  {t.short ?? t.name}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => { setUsed(true); setOpen(true); }} className={cn(tab, inMore ? 'text-[#7ce38b]' : 'text-white/70 active:text-white')}>
              <LayoutGrid className="h-6 w-6" strokeWidth={inMore ? 2.4 : 1.8} />
              Más
            </button>
          </li>
        </ul>
      </nav>
      {used && <Suspense fallback={null}><MoreSheet open={open} onOpenChange={setOpen} items={more} actions={actions} /></Suspense>}
    </>
  );
};
