import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useUpdateLesson } from '@/hooks/useAdminData';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';
import { VideoUploader, deleteCourseVideo } from './VideoUploader';

interface LessonEditFormProps {
  lesson: Tables<'lessons'>;
  onClose: () => void;
}

/** Edita una lección que ya existe. Móntalo con key={lesson.id}. */
export const LessonEditForm = ({ lesson, onClose }: LessonEditFormProps) => {
  const original = lesson.video_url ?? '';
  const [title, setTitle] = useState(lesson.title);
  const [description, setDescription] = useState(lesson.description ?? '');
  const [videoUrl, setVideoUrl] = useState(original);
  const [duration, setDuration] = useState(lesson.duration_minutes ? String(lesson.duration_minutes) : '');
  const [order, setOrder] = useState(String(lesson.sort_order ?? 0));
  const [freePreview, setFreePreview] = useState(!!lesson.is_free_preview);
  const [uploading, setUploading] = useState(false);
  // Videos subidos en esta ventana: los que no se guarden se borran al salir.
  const uploaded = useRef<string[]>([]);
  const updateLesson = useUpdateLesson();
  const { toast } = useToast();
  const busy = uploading || updateLesson.isPending;

  const cleanUp = (keep: string) => {
    for (const url of new Set([original, ...uploaded.current])) {
      if (url && url !== keep) void deleteCourseVideo(url);
    }
  };

  const handleClose = () => {
    if (busy) return;
    cleanUp(original);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    try {
      await updateLesson.mutateAsync({
        id: lesson.id,
        title: title.trim(),
        description: description.trim() || null,
        video_url: videoUrl || null,
        duration_minutes: duration ? parseInt(duration) : null,
        sort_order: parseInt(order) || 0,
        is_free_preview: freePreview,
      });
      // El video anterior se borra solo cuando el cambio ya quedó guardado.
      cleanUp(videoUrl);
      toast({ title: 'Lección guardada' });
      onClose();
    } catch {
      toast({ title: 'No se pudo guardar la lección', description: 'Inténtalo de nuevo. No cierres esta ventana.', variant: 'destructive' });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar lección</DialogTitle>
          <DialogDescription>Los cambios se aplican al tocar Guardar.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Video</Label>
            <VideoUploader
              value={videoUrl}
              onChange={(url) => { if (url) uploaded.current.push(url); setVideoUrl(url); }}
              folder="lessons"
              keepFile
              onUploadingChange={setUploading}
              onMinutes={(m) => setDuration(String(m))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-title">Título</Label>
            <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-desc">Descripción</Label>
            <Textarea id="edit-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-duration">Duración (min)</Label>
              <Input id="edit-duration" type="number" min={0} value={duration} onChange={(e) => setDuration(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-order">Orden</Label>
              <Input id="edit-order" type="number" min={0} value={order} onChange={(e) => setOrder(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="edit-preview">Vista previa gratuita</Label>
            <Switch id="edit-preview" checked={freePreview} onCheckedChange={setFreePreview} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={handleClose} className="flex-1" disabled={busy}>
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={busy}>
              {uploading ? 'Subiendo video...' : updateLesson.isPending ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
