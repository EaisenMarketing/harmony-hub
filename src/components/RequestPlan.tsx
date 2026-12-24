import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

/**
 * Pedir la activación de un plan mientras no hay cobro en línea.
 * Llega al CRM del administrador, que activa la cuenta y escribe a la persona.
 */
export const RequestPlan = ({ kind, plan, detail, className }: {
  kind: 'maestro' | 'alumno'; plan: string; detail: string; className?: string;
}) => {
  const { user } = useAuth();
  const qc = useQueryClient();
  const source = `plan_${kind}`;
  const key = ['plan-request', source, user?.id];

  const { data: sent } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from('contact_leads').select('id')
        .eq('email', user!.email!).eq('source', source).eq('status', 'new').limit(1);
      if (error) throw error;
      return data.length > 0;
    },
    enabled: !!user?.email,
  });

  const request = useMutation({
    mutationFn: async () => {
      const name = String(user?.user_metadata?.full_name || user?.email || '').slice(0, 100);
      const { error } = await supabase.from('contact_leads').insert({
        full_name: name, email: user!.email!, source, message: `Quiere activar el plan ${plan}. ${detail}`.slice(0, 2000),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.setQueryData(key, true),
    onError: () => toast({ title: 'No se pudo enviar', description: 'Revisa tu conexión e intenta de nuevo.', variant: 'destructive' }),
  });

  if (sent) {
    return (
      <p className={`flex items-center gap-2 text-sm text-foreground ${className ?? ''}`} role="status">
        <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" aria-hidden />
        Recibimos tu solicitud. Te escribimos a {user?.email} para activar tu plan.
      </p>
    );
  }
  return (
    <Button className={cn('h-auto min-h-10 max-w-full whitespace-normal py-2', className)} onClick={() => request.mutate()} disabled={!user || request.isPending}>
      Pedir activación del plan {plan}
    </Button>
  );
};
