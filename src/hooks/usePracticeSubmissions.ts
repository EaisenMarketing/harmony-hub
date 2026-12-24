import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { sendSystemEmail } from '@/lib/system-email';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;
const BUCKET = 'practice-media';

export const MAX_PRACTICE_BYTES = 50 * 1024 * 1024;

export interface PracticeSubmission {
  id: string;
  student_id: string;
  student_name: string;
  teacher_account_id: string | null;
  instrument: string | null;
  title: string;
  notes: string | null;
  media_path: string;
  media_type: string;
  priority: boolean;
  status: 'pending' | 'reviewed';
  feedback: string | null;
  reviewer_name: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export const useCanSubmitPractice = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['can-submit-practice', user?.id],
    queryFn: async () => {
      const { data, error } = await db.rpc('can_submit_practice');
      if (error) throw error;
      return !!data;
    },
    enabled: !!user,
  });
};

export const useMyPractices = () => {
  const { user } = useAuth();
  return useQuery<PracticeSubmission[]>({
    queryKey: ['my-practices', user?.id],
    queryFn: async () => {
      const { data, error } = await db
        .from('practice_submissions')
        .select('*')
        .eq('student_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
};

/** Prácticas por responder: las de un estudio, o las de la escuela si no se indica ninguno. */
export const usePracticeInbox = (accountId?: string) => {
  const { user } = useAuth();
  return useQuery<PracticeSubmission[]>({
    queryKey: ['practice-inbox', user?.id, accountId ?? 'escuela'],
    queryFn: async () => {
      const base = db.from('practice_submissions').select('*');
      const { data, error } = await (accountId
        ? base.eq('teacher_account_id', accountId)
        : base.is('teacher_account_id', null).neq('student_id', user!.id)
      ).order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
};

/** Enlace temporal y privado para oír o ver la grabación. */
export const usePracticeMediaUrl = (path: string) =>
  useQuery({
    queryKey: ['practice-media', path],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 2 * 3600);
      if (error) throw error;
      return data.signedUrl;
    },
    staleTime: 60 * 60_000,
    refetchOnWindowFocus: false,
  });

const EXTENSIONS: Record<string, string> = {
  'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/mpeg': 'mp3', 'audio/webm': 'webm', 'audio/wav': 'wav',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};

export const useSubmitPractice = () => {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ title, notes, media }: { title: string; notes: string; media: Blob }) => {
      const type = media.type.split(';')[0];
      const path = `${user!.id}/${crypto.randomUUID()}.${EXTENSIONS[type] ?? 'bin'}`;
      const up = await supabase.storage.from(BUCKET).upload(path, media, { contentType: type });
      if (up.error) throw new Error('No se pudo subir la grabación. Revisa tu conexión y vuelve a intentarlo.');

      const { data: id, error } = await db.rpc('submit_practice', { _title: title, _notes: notes, _media_path: path });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw new Error(error.message);
      }
      sendSystemEmail('practice_submitted', { practiceId: id });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-practices'] }),
  });
};

export const useWithdrawPractice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: PracticeSubmission) => {
      const { data, error } = await db.from('practice_submissions').delete().eq('id', p.id).select('id');
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error('Tu maestro ya respondió esta práctica.');
      await supabase.storage.from(BUCKET).remove([p.media_path]);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['my-practices'] }),
  });
};

export const useReviewPractice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, feedback }: { id: string; feedback: string }) => {
      const { error } = await db.rpc('review_practice', { _id: id, _feedback: feedback });
      if (error) throw new Error(error.message);
      sendSystemEmail('practice_reviewed', { practiceId: id });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['practice-inbox'] }),
  });
};
