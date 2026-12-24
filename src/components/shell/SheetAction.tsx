import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

const row = 'flex h-12 w-full items-center gap-3 rounded-xl bg-muted px-4 text-left font-medium text-foreground active:opacity-60';

/** Renglón de cuenta dentro de "Más": un enlace o un botón. */
export const SheetAction = ({ icon: Icon, to, onClick, children }: { icon: LucideIcon; to?: string; onClick?: () => void; children: ReactNode }) =>
  to ? <Link to={to} onClick={onClick} className={row}><Icon className="h-5 w-5" /> {children}</Link>
    : <button type="button" onClick={onClick} className={row}><Icon className="h-5 w-5" /> {children}</button>;
