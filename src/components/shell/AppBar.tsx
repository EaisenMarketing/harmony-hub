import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import logo from '@/assets/logo.webp';

interface Props { title: string; /** Ruta a la que regresa; sin ella se ve el logo. */ back?: string; children?: ReactNode }

/** Barra superior de los paneles en el teléfono. */
export const AppBar = ({ title, back, children }: Props) => (
  <header className="md:hidden sticky top-0 z-40 flex items-end bg-black text-white app-bar">
    <div className="flex h-14 w-full items-center gap-1 px-2">
      {back ? (
        <Link to={back} aria-label="Volver" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:bg-white/15">
          <ChevronLeft className="h-6 w-6" />
        </Link>
      ) : (
        <span className="brand-mark mx-2 h-9 w-9"><img src={logo} alt="" /></span>
      )}
      <p className="min-w-0 flex-1 truncate text-[17px] font-semibold">{title}</p>
      {children}
    </div>
  </header>
);
