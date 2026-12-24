import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { deleteAudio } from '@/lib/chart/audio-store';
import { isChartDoc, soundingKey, type ChartDoc } from '@/lib/chart/model';
import { keyName } from '@/lib/chart/theory';

export interface SavedChart {
  id: string;
  doc: ChartDoc;
  isPublic: boolean;
  shareCode: string;
  updatedAt: string;
}

// Los charts viven en la tabla `scores` (content.chart): heredan sus permisos y su enlace para compartir.
interface Row { id: string; content: { chart?: unknown } | null; is_public: boolean; share_code: string; updated_at: string }

const toChart = (r: Row): SavedChart | null =>
  isChartDoc(r.content?.chart)
    ? { id: r.id, doc: r.content.chart, isPublic: r.is_public, shareCode: r.share_code, updatedAt: r.updated_at }
    : null;

const COLS = 'id, content, is_public, share_code, updated_at';

export const useMyCharts = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['charts', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('scores').select(COLS)
        .eq('user_id', user!.id)
        .not('content->chart', 'is', null)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as Row[]).map(toChart).filter((c): c is SavedChart => !!c);
    },
  });
};

export const useSharedChart = (code?: string) =>
  useQuery({
    queryKey: ['chart-share', code],
    enabled: !!code,
    queryFn: async () => {
      const { data, error } = await supabase.from('scores').select(COLS).eq('share_code', code!).eq('is_public', true).maybeSingle();
      if (error) throw error;
      return data ? toChart(data as unknown as Row) : null;
    },
  });

export const useSaveChart = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, doc, isPublic }: { id?: string; doc: ChartDoc; isPublic: boolean }) => {
      if (!user?.id) throw new Error('Inicia sesión para guardar');
      const payload = {
        user_id: user.id,
        title: doc.title || 'Chart sin título',
        description: doc.artist || null,
        key_signature: keyName(soundingKey(doc)),
        time_signature: `${doc.meter}/${doc.meter === 6 ? 8 : 4}`,
        tempo: Math.round(doc.tempo),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        content: { measures: [], chart: doc } as any,
        is_public: isPublic,
      };
      const q = id
        ? supabase.from('scores').update(payload).eq('id', id)
        : supabase.from('scores').insert(payload);
      const { data, error } = await q.select(COLS).single();
      if (error) throw error;
      return toChart(data as unknown as Row)!;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charts'] }),
  });
};

export const useDeleteChart = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('scores').delete().eq('id', id);
      if (error) throw error;
      await deleteAudio(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charts'] }),
  });
};
