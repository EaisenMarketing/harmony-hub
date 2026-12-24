import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import type { PostTag } from '@/lib/community';

export interface Member {
  user_id: string; full_name: string | null; avatar_url: string | null;
  level: number; instrument: string | null; is_team: boolean;
}
export interface CommunityPost {
  id: string; user_id: string; title: string | null; content: string; image_url: string | null;
  tag: PostTag; pinned: boolean; created_at: string;
  author?: Member; likes: number; liked: boolean; comments: number; lastActivity: string;
}
export interface CommunityComment {
  id: string; post_id: string; user_id: string; parent_id: string | null; content: string; created_at: string;
  author?: Member; likes: number; liked: boolean;
}

/** Nombre, foto y nivel de quienes participan: los perfiles son privados y solo esto se comparte. */
const fetchMembers = async (ids: string[]) => {
  const { data } = await supabase.rpc('community_authors', { _ids: [...new Set(ids)] });
  return new Map(((data ?? []) as Member[]).map((m) => [m.user_id, m]));
};

export const useCommunityFeed = (enabled: boolean) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['community-feed', user?.id],
    enabled: !!user && enabled,
    queryFn: async () => {
      const { data: posts, error } = await supabase
        .from('community_posts').select('*')
        .order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      if (!posts.length) return [];
      const ids = posts.map((p) => p.id);
      const [members, likes, comments] = await Promise.all([
        fetchMembers(posts.map((p) => p.user_id)),
        supabase.from('community_likes').select('post_id, user_id').in('post_id', ids),
        supabase.from('community_comments').select('post_id, created_at').in('post_id', ids),
      ]);
      return posts.map((p): CommunityPost => {
        const ls = likes.data?.filter((l) => l.post_id === p.id) ?? [];
        const cs = comments.data?.filter((c) => c.post_id === p.id) ?? [];
        return {
          ...p, tag: p.tag as PostTag, author: members.get(p.user_id),
          likes: ls.length, liked: ls.some((l) => l.user_id === user?.id), comments: cs.length,
          lastActivity: cs.reduce((a, c) => (c.created_at > a ? c.created_at : a), p.created_at),
        };
      });
    },
  });
};

export const usePostComments = (postId: string | null) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['post-comments', postId],
    enabled: !!postId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('community_comments').select('*').eq('post_id', postId!).order('created_at', { ascending: true });
      if (error) throw error;
      if (!data.length) return [];
      const [members, likes] = await Promise.all([
        fetchMembers(data.map((c) => c.user_id)),
        supabase.from('community_comment_likes').select('comment_id, user_id').in('comment_id', data.map((c) => c.id)),
      ]);
      return data.map((c): CommunityComment => {
        const ls = likes.data?.filter((l) => l.comment_id === c.id) ?? [];
        return { ...c, author: members.get(c.user_id), likes: ls.length, liked: ls.some((l) => l.user_id === user?.id) };
      });
    },
  });
};

export interface RankRow {
  user_id: string; full_name: string | null; avatar_url: string | null; instrument: string | null;
  points: number; total: number; level: number; place: number | null;
}
/** Los diez primeros del periodo y, siempre, mi propia fila. */
export const useCommunityRanking = (days: number | null, enabled: boolean) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['community-ranking', days, user?.id],
    enabled: !!user && enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('community_ranking', days ? { _days: days } : {});
      if (error) throw error;
      const rows = (data ?? []) as RankRow[];
      return { top: rows.filter((r) => r.place !== null && r.place <= 10), me: rows.find((r) => r.user_id === user!.id) ?? null };
    },
  });
};

/** Todo lo que escribe en la comunidad refresca lo mismo y avisa igual si falla. */
const useCommunityMutation = <T,>(run: (input: T, userId: string) => PromiseLike<{ error: { message: string } | null }>) => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: T) => {
      const { error } = await run(input, user!.id);
      if (error) throw new Error(error.message);
    },
    onError: (e: Error) => toast({
      title: 'No se pudo guardar',
      description: /row-level|duplicate|violates/i.test(e.message) ? 'Actualiza la página e intenta de nuevo.' : e.message,
      variant: 'destructive',
    }),
    onSettled: () => Promise.all(['community-feed', 'post-comments', 'community-ranking'].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
};

export const useCreatePost = () => useCommunityMutation(
  (p: { title: string | null; content: string; image_url: string | null; tag: PostTag }, user_id) =>
    supabase.from('community_posts').insert({ ...p, user_id }));
export const useDeletePost = () => useCommunityMutation((id: string) => supabase.from('community_posts').delete().eq('id', id));
export const usePinPost = () => useCommunityMutation(
  ({ id, pinned }: { id: string; pinned: boolean }) => supabase.from('community_posts').update({ pinned }).eq('id', id));
export const useToggleLike = () => useCommunityMutation(({ id, liked }: { id: string; liked: boolean }, user_id) =>
  liked
    ? supabase.from('community_likes').delete().eq('post_id', id).eq('user_id', user_id)
    : supabase.from('community_likes').insert({ post_id: id, user_id }));
export const useToggleCommentLike = () => useCommunityMutation(({ id, liked }: { id: string; liked: boolean }, user_id) =>
  liked
    ? supabase.from('community_comment_likes').delete().eq('comment_id', id).eq('user_id', user_id)
    : supabase.from('community_comment_likes').insert({ comment_id: id, user_id }));
export const useAddComment = () => useCommunityMutation(
  (c: { post_id: string; content: string; parent_id: string | null }, user_id) =>
    supabase.from('community_comments').insert({ ...c, user_id }));
export const useDeleteComment = () => useCommunityMutation((id: string) => supabase.from('community_comments').delete().eq('id', id));

export const uploadCommunityImage = async (userId: string, file: File): Promise<string> => {
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type];
  if (!ext) throw new Error('Usa una imagen JPG, PNG, WebP o GIF.');
  if (file.size > 8 * 1024 * 1024) throw new Error('La imagen pesa más de 8 MB.');
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('community-media').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return supabase.storage.from('community-media').getPublicUrl(path).data.publicUrl;
};
