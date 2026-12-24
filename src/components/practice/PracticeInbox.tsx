import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { INSTRUMENT_PLAN_MAP, type InstrumentSlug } from '@/lib/instrument-access';
import { usePracticeInbox, useReviewPractice, type PracticeSubmission } from '@/hooks/usePracticeSubmissions';
import { PracticeMedia } from './PracticeMedia';

const ReviewCard = ({ p }: { p: PracticeSubmission }) => {
  const [text, setText] = useState('');
  const review = useReviewPractice();
  const instrument = INSTRUMENT_PLAN_MAP[p.instrument as InstrumentSlug]?.label;

  const send = () => review.mutate({ id: p.id, feedback: text.trim() }, {
    onSuccess: () => toast({ title: 'Respuesta enviada', description: `Avisamos a ${p.student_name}.` }),
    onError: (e) => toast({ title: 'No se pudo enviar', description: e.message, variant: 'destructive' }),
  });

  return (
    <li className="border border-border rounded-lg p-4 space-y-3 bg-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground break-words">{p.title}</h3>
          <p className="text-sm text-muted-foreground break-words">
            {p.student_name}{instrument && `, ${instrument}`}, {formatDistanceToNow(new Date(p.created_at), { addSuffix: true, locale: es })}
          </p>
        </div>
        {p.priority && p.status === 'pending' && <Badge className="shrink-0">Prioritaria</Badge>}
      </div>
      {p.notes && <p className="text-sm text-foreground whitespace-pre-wrap break-words">{p.notes}</p>}
      <PracticeMedia path={p.media_path} type={p.media_type} label={`Práctica de ${p.student_name}: ${p.title}`} />
      {p.status === 'reviewed' ? (
        <div className="p-4 rounded-lg bg-primary/10">
          <p className="text-sm font-semibold text-foreground mb-1">Respondió {p.reviewer_name}</p>
          <p className="text-sm text-foreground whitespace-pre-wrap break-words">{p.feedback}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea aria-label={`Respuesta para ${p.student_name}`} value={text} rows={4} maxLength={4000} disabled={review.isPending}
            onChange={(e) => setText(e.target.value)} placeholder="Qué hizo bien, qué corregir y qué practicar esta semana" />
          <Button onClick={send} disabled={review.isPending || text.trim().length < 5} className="gap-2">
            {review.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Enviar respuesta
          </Button>
        </div>
      )}
    </li>
  );
};

/** Bandeja del maestro. Con accountId muestra las de su estudio; sin él, las de la escuela. */
export const PracticeInbox = ({ accountId }: { accountId?: string }) => {
  const { data = [], isLoading, isError } = usePracticeInbox(accountId);
  if (isLoading) return <Loader2 className="w-6 h-6 animate-spin text-primary" />;
  if (isError) return <p className="text-sm text-destructive">No pudimos cargar las prácticas. Recarga la página.</p>;

  const pending = data.filter((p) => p.status === 'pending').sort((a, b) => Number(b.priority) - Number(a.priority));
  const reviewed = data.filter((p) => p.status === 'reviewed').reverse();

  return (
    <div className="space-y-8 max-w-3xl">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Por responder ({pending.length})</h2>
        {!pending.length && (
          <p className="text-sm text-muted-foreground">
            {data.length ? 'Estás al día.' : 'Cuando un alumno envíe una grabación, aparecerá aquí y te avisaremos por correo.'}
          </p>
        )}
        <ul className="space-y-3">{pending.map((p) => <ReviewCard key={p.id} p={p} />)}</ul>
      </section>
      {!!reviewed.length && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Respondidas</h2>
          <ul className="space-y-3">{reviewed.map((p) => <ReviewCard key={p.id} p={p} />)}</ul>
        </section>
      )}
    </div>
  );
};
