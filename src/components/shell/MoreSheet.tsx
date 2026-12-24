import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { isNavActive, type NavItem } from './nav';

interface Props { open: boolean; onOpenChange: (open: boolean) => void; items: NavItem[]; actions?: (close: () => void) => ReactNode }

const MoreSheet = ({ open, onOpenChange, items, actions }: Props) => {
  const { pathname } = useLocation();
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="text-xl">Más</DialogTitle>
        <DialogDescription className="sr-only">Todas las secciones</DialogDescription>
        <ul className="grid grid-cols-4 gap-x-1 gap-y-4 pt-2">
          {items.map((i) => {
            const on = isNavActive(pathname, i.href);
            return (
              <li key={i.href}>
                <Link to={i.href} onClick={close} aria-current={on ? 'page' : undefined} className="flex flex-col items-center gap-2 text-center active:opacity-60">
                  <span className={cn('flex h-14 w-14 items-center justify-center rounded-2xl', on ? 'bg-black text-[#7ce38b]' : 'bg-muted text-foreground')}>
                    <i.icon className="h-6 w-6" strokeWidth={1.8} />
                  </span>
                  <span className="text-xs leading-tight text-foreground">{i.short ?? i.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {actions && <div className="mt-2 space-y-2">{actions(close)}</div>}
      </DialogContent>
    </Dialog>
  );
};

export default MoreSheet;
