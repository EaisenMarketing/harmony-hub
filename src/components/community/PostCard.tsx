import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Heart, MessageCircle, MoreHorizontal, Pin, Play, Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useIsAdmin } from '@/hooks/useAdminData';
import {
  useAddComment, useDeleteComment, useDeletePost, usePinPost, usePostComments, useToggleCommentLike, useToggleLike,
  type CommunityComment, type CommunityPost, type Member,
} from '@/hooks/useCommunity';
import { TAGS, levelName, youtubeId } from '@/lib/community';
import { INSTRUMENTS } from '@/lib/instruments';
import { cn } from '@/lib/utils';
import { MemberAvatar, memberName } from './MemberAvatar';

const ago = (date: string) => formatDistanceToNow(new Date(date), { addSuffix: true, locale: es });

/** El texto con sus enlaces; nunca se interpreta como HTML. */
const RichText = ({ text }: { text: string }) => (
  <p className="whitespace-pre-wrap break-words leading-relaxed">
    {text.split(/(https?:\/\/[^\s]+)/).map((part, i): ReactNode => (/^https?:\/\//.test(part)
      ? <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow ugc" className="text-primary underline underline-offset-2">{part}</a>
      : <Fragment key={i}>{part}</Fragment>))}
  </p>
);

/** El video no se carga (ni avisa a YouTube) hasta que se toca. */
const YouTube = ({ id }: { id: string }) => {
  const [on, setOn] = useState(false);
  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} title="Video de YouTube" allow="autoplay; encrypted-media; fullscreen" className="h-full w-full" />
      ) : (
        <button onClick={() => setOn(true)} className="flex h-full w-full items-center justify-center gap-3 font-semibold text-white">
          <Play className="h-6 w-6 fill-current" /> Ver video de YouTube
        </button>
      )}
    </div>
  );
};

const Byline = ({ member, date, children }: { member?: Member; date: string; children?: ReactNode }) => {
  const instrument = INSTRUMENTS.find((i) => i.id === member?.instrument)?.label;
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold">{memberName(member?.full_name)}</p>
      <p className="text-sm text-muted-foreground">
        {member?.is_team ? 'Equipo de Acorde Live' : [levelName(member?.level ?? 1), instrument].filter(Boolean).join(', ')}, {ago(date)}{children}
      </p>
    </div>
  );
};

const LikeButton = ({ liked, count, onClick }: { liked: boolean; count: number; onClick: () => void }) => (
  <Button variant="ghost" className={cn('h-11 gap-2 px-3', liked && 'text-rose-600 dark:text-rose-400')} onClick={onClick} aria-pressed={liked} aria-label={`Me gusta, ${count}`}>
    <Heart className={cn('h-5 w-5', liked && 'fill-current')} /> <span className="tabular-nums">{count}</span>
  </Button>
);

const ConfirmDelete = ({ open, what, onClose, onConfirm }: { open: boolean; what: string; onClose: () => void; onConfirm: () => void }) => (
  <AlertDialog open={open} onOpenChange={(o) => !o && onClose()}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>¿Borrar {what}?</AlertDialogTitle>
        <AlertDialogDescription>También se borran sus respuestas y los puntos que dio. No se puede deshacer.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction onClick={onConfirm}>Borrar</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const Reply = ({ postId, parentId, onDone, autoFocus }: { postId: string; parentId: string | null; onDone?: () => void; autoFocus?: boolean }) => {
  const [text, setText] = useState('');
  const add = useAddComment();
  const send = () => {
    if (!text.trim() || add.isPending) return;
    add.mutate({ post_id: postId, parent_id: parentId, content: text.trim() }, { onSuccess: () => { setText(''); onDone?.(); } });
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2">
      <Textarea
        value={text} onChange={(e) => setText(e.target.value)} rows={1} maxLength={2000} autoFocus={autoFocus}
        placeholder={parentId ? 'Escribe tu respuesta' : 'Escribe un comentario'} aria-label={parentId ? 'Tu respuesta' : 'Tu comentario'}
        className="min-h-11 flex-1 resize-none text-base [field-sizing:content]"
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}
      />
      <Button type="submit" className="h-11" disabled={!text.trim() || add.isPending}>Enviar</Button>
    </form>
  );
};

const Comment = ({ comment, replies = [], onReply }: { comment: CommunityComment; replies?: CommunityComment[]; onReply?: () => void }) => {
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin();
  const like = useToggleCommentLike();
  const del = useDeleteComment();
  const [asking, setAsking] = useState(false);
  return (
    <li>
      <div className="flex gap-3">
        <MemberAvatar small name={comment.author?.full_name} url={comment.author?.avatar_url} level={comment.author?.level} />
        <div className="min-w-0 flex-1">
          <Byline member={comment.author} date={comment.created_at} />
          <div className="mt-1"><RichText text={comment.content} /></div>
          <div className="-ml-3 flex items-center">
            <LikeButton liked={comment.liked} count={comment.likes} onClick={() => !like.isPending && like.mutate({ id: comment.id, liked: comment.liked })} />
            {onReply && <Button variant="ghost" className="h-11 px-3" onClick={onReply}>Responder</Button>}
            {(comment.user_id === user?.id || isAdmin) && <Button variant="ghost" className="h-11 px-3 text-muted-foreground" onClick={() => setAsking(true)}>Borrar</Button>}
          </div>
        </div>
      </div>
      {replies.length > 0 && <ul className="ml-11 mt-2 space-y-3">{replies.map((r) => <Comment key={r.id} comment={r} onReply={onReply} />)}</ul>}
      <ConfirmDelete open={asking} what="este comentario" onClose={() => setAsking(false)} onConfirm={() => del.mutate(comment.id)} />
    </li>
  );
};

const Comments = ({ postId }: { postId: string }) => {
  const { data = [], isLoading } = usePostComments(postId);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const top = data.filter((c) => !c.parent_id);
  return (
    <div className="space-y-4 border-t border-border pt-4">
      {isLoading ? <p className="text-sm text-muted-foreground">Cargando comentarios…</p> : top.length > 0 && (
        <ul className="space-y-4">
          {top.map((c) => (
            <Fragment key={c.id}>
              <Comment comment={c} replies={data.filter((r) => r.parent_id === c.id)} onReply={() => setReplyTo(c.id)} />
              {replyTo === c.id && <li className="ml-11"><Reply postId={postId} parentId={c.id} autoFocus onDone={() => setReplyTo(null)} /></li>}
            </Fragment>
          ))}
        </ul>
      )}
      <Reply postId={postId} parentId={null} />
    </div>
  );
};

export const PostCard = ({ post, focused }: { post: CommunityPost; focused?: boolean }) => {
  const { user } = useAuth();
  const { data: isAdmin } = useIsAdmin();
  const like = useToggleLike();
  const del = useDeletePost();
  const pin = usePinPost();
  const [open, setOpen] = useState(!!focused);
  const [asking, setAsking] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const tag = TAGS.find((t) => t.id === post.tag);
  const video = youtubeId(post.content);

  // Desde un aviso se llega directo a la publicación, con sus comentarios abiertos.
  useEffect(() => { if (focused) { setOpen(true); ref.current?.scrollIntoView({ block: 'start' }); } }, [focused]);

  return (
    <article ref={ref} className={cn('scroll-mt-24 space-y-3 rounded-xl border bg-card p-4 sm:p-5', post.pinned ? 'border-primary/50' : 'border-border')}>
      <div className="flex items-start gap-3">
        <MemberAvatar name={post.author?.full_name} url={post.author?.avatar_url} level={post.author?.level} />
        <Byline member={post.author} date={post.created_at} />
        {(post.user_id === user?.id || isAdmin) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="-mr-2 -mt-1 h-11 w-11" aria-label="Opciones de la publicación"><MoreHorizontal className="h-5 w-5" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {isAdmin && <DropdownMenuItem onClick={() => pin.mutate({ id: post.id, pinned: !post.pinned })}><Pin className="mr-2 h-4 w-4" />{post.pinned ? 'Dejar de fijar' : 'Fijar arriba'}</DropdownMenuItem>}
              <DropdownMenuItem onClick={() => setAsking(true)}><Trash2 className="mr-2 h-4 w-4" />Borrar</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {post.pinned && <span className="inline-flex items-center gap-1 font-medium text-primary"><Pin className="h-3.5 w-3.5" />Fijado</span>}
        {tag && <span className={cn('rounded-full px-2.5 py-0.5 font-medium', tag.color)}>{tag.label}</span>}
      </div>
      {post.title && <h3 className="text-lg font-bold leading-snug">{post.title}</h3>}
      <RichText text={post.content} />
      {video && <YouTube id={video} />}
      {post.image_url && <img loading="lazy" decoding="async" src={post.image_url} alt={`Imagen de ${memberName(post.author?.full_name)}`} className="max-h-[520px] w-full rounded-lg bg-muted object-contain" />}
      <div className="-ml-3 flex items-center">
        <LikeButton liked={post.liked} count={post.likes} onClick={() => !like.isPending && like.mutate({ id: post.id, liked: post.liked })} />
        <Button variant="ghost" className="h-11 gap-2 px-3" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <MessageCircle className="h-5 w-5" /> {post.comments === 0 ? 'Comentar' : post.comments === 1 ? '1 comentario' : `${post.comments} comentarios`}
        </Button>
      </div>
      {open && <Comments postId={post.id} />}
      <ConfirmDelete open={asking} what="esta publicación" onClose={() => setAsking(false)} onConfirm={() => del.mutate(post.id)} />
    </article>
  );
};
