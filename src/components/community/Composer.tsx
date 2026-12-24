import { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useAdminData';
import { toast } from '@/hooks/use-toast';
import { uploadCommunityImage, useCreatePost } from '@/hooks/useCommunity';
import { TAGS, type PostTag } from '@/lib/community';

export interface Draft { title: string; content: string; tag: PostTag }

/** Escribir una publicación. Se abre desde la barra o con una idea ya empezada. */
export const Composer = ({ draft, onClose }: { draft: Draft; onClose: () => void }) => {
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin();
  const [title, setTitle] = useState(draft.title);
  const [content, setContent] = useState(draft.content);
  const [tag, setTag] = useState<PostTag>(draft.tag);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const create = useCreatePost();
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || busy) return;
    setBusy(true);
    let image_url: string | null = null;
    try {
      if (file && user) image_url = await uploadCommunityImage(user.id, file);
    } catch (err) {
      setBusy(false);
      toast({ title: 'No se pudo subir la imagen', description: err instanceof Error ? err.message : undefined, variant: 'destructive' });
      return;
    }
    create.mutate({ title: title.trim() || null, content: content.trim(), tag, image_url }, {
      onSuccess: () => { toast({ title: 'Publicado' }); onClose(); },
      onSettled: () => setBusy(false),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-border bg-card p-4">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título (opcional)" aria-label="Título" maxLength={120} className="h-11 text-base font-semibold" />
      <Textarea
        autoFocus value={content} onChange={(e) => setContent(e.target.value)} rows={4} maxLength={5000}
        placeholder="Escribe aquí. Si pegas un enlace de YouTube, el video se ve en la publicación." aria-label="Tu publicación" className="text-base"
      />
      {preview && (
        <div className="relative inline-block">
          <img src={preview} alt="Imagen elegida" className="max-h-48 rounded-lg" />
          <Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 h-9 w-9" onClick={() => setFile(null)} aria-label="Quitar imagen"><X className="h-4 w-4" /></Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={tag} onValueChange={(v) => setTag(v as PostTag)}>
          <SelectTrigger className="h-11 w-36" aria-label="Categoría"><SelectValue /></SelectTrigger>
          <SelectContent>
            {TAGS.filter((t) => isAdmin || t.id !== 'announcement').map((t) => <SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm focus-within:ring-2 focus-within:ring-ring">
          <ImagePlus className="h-4 w-4" /> Imagen
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ''; }} />
        </label>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" className="h-11" onClick={onClose}>Cancelar</Button>
          <Button type="submit" className="h-11 gap-2" disabled={busy || !content.trim()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Publicar
          </Button>
        </div>
      </div>
    </form>
  );
};
