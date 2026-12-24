import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { levelName } from '@/lib/community';
import { cn } from '@/lib/utils';

export const memberName = (name?: string | null) => name || 'Alumno';
const initials = (name?: string | null) => memberName(name).split(/\s+/).map((n) => n[0]).join('').toUpperCase().slice(0, 2);

/** Foto con el número de nivel encima. */
export const MemberAvatar = ({ name, url, level, small }: { name?: string | null; url?: string | null; level?: number; small?: boolean }) => (
  <span className="relative inline-block shrink-0 self-start">
    <Avatar className={small ? 'h-8 w-8' : 'h-11 w-11'}>
      <AvatarImage src={url || undefined} alt="" />
      <AvatarFallback className={small ? 'text-xs' : 'text-sm'}>{initials(name)}</AvatarFallback>
    </Avatar>
    {level !== undefined && (
      <span
        title={`Nivel ${level}: ${levelName(level)}`} aria-label={`Nivel ${level}`}
        className={cn('absolute -bottom-1 -right-1 grid place-items-center rounded-full bg-primary font-bold text-primary-foreground ring-2 ring-card', small ? 'h-4 w-4 text-[10px]' : 'h-5 w-5 text-xs')}
      >
        {level}
      </span>
    )}
  </span>
);
