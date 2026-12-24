import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { CertificateData } from '@/lib/certificate';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export interface Certificate extends CertificateData {
  id: string;
  course_id: string | null;
  name_confirmed_at: string | null;
}

export const useMyCertificates = () => {
  const { user } = useAuth();
  return useQuery<Certificate[]>({
    queryKey: ['my-certificates', user?.id],
    queryFn: async () => {
      const { data, error } = await db
        .from('certificates')
        .select('id, course_id, student_name, course_title, issued_at, verification_code, name_confirmed_at')
        .eq('user_id', user!.id)
        .order('issued_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
};

export const useConfirmCertificateName = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await db.rpc('confirm_certificate_name', { _id: id, _name: name });
      if (error) throw new Error(error.message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['my-certificates'] }),
  });
};

/** Comprobación pública de un certificado por su código. */
export const usePublicCertificate = (code?: string) =>
  useQuery<CertificateData | null>({
    queryKey: ['public-certificate', code],
    queryFn: async () => {
      const { data, error } = await db.rpc('verify_certificate', { _code: code });
      if (error) throw error;
      return data?.[0] ?? null;
    },
    enabled: !!code,
  });
