import { Link } from 'react-router-dom';
import { Mic } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Acceso al envío de prácticas desde otras pantallas; en el celular el menú inferior no lo muestra. */
export const PracticeLink = ({ className }: { className?: string }) => (
  <Button asChild variant="outline" className={cn('gap-2 w-full sm:w-auto', className)}>
    <Link to="/portal/practicas"><Mic className="w-4 h-4" /> Enviar una práctica a mi maestro</Link>
  </Button>
);
