import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

/** Guarda el enlace de la grabación de una clase que ya pasó. Los inscritos reciben el aviso. */
export const RecordingButton = ({ id, url, className }: { id: string; url: string | null; className?: string }) => {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(url ?? '');
  const qc = useQueryClient();
  const { toast } = useToast();
  const save = useMutation({
    mutationFn: async () => {
      const link = value.trim();
      if (link && !/^https:\/\/\S+\.\S+/.test(link)) throw new Error('El enlace debe empezar con https://');
      const { error } = await supabase.from('live_classes').update({ recording_url: link || null, is_recorded: !!link }).eq('id', id);
      if (error) throw error;
      return !!link;
    },
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ['admin-live-classes'] });
      qc.invalidateQueries({ queryKey: ['instructor-live-classes'] });
      toast({ title: saved ? 'Grabación guardada' : 'Grabación quitada', description: saved ? 'Tus alumnos ya la ven en su Calendario.' : undefined });
      setOpen(false);
    },
    onError: (e: Error) => toast({ title: 'No se pudo guardar', description: e.message, variant: 'destructive' }),
  });

  return (
    <>
      <Button size="sm" variant={url ? 'secondary' : 'outline'} className={className} onClick={() => { setValue(url ?? ''); setOpen(true); }}>
        <Film className="w-4 h-4" /> {url ? 'Cambiar grabación' : 'Agregar grabación'}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Grabación de la clase</DialogTitle>
            <DialogDescription>Pega el enlace que te da Zoom al terminar de grabar. Solo lo ven los alumnos con plan vigente.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={`rec-${id}`}>Enlace de la grabación</Label>
              <Input id={`rec-${id}`} type="url" value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://zoom.us/rec/share/…" />
            </div>
            <Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending ? 'Guardando…' : 'Guardar grabación'}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
