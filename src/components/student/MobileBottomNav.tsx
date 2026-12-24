import { GraduationCap, LogOut, Presentation, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AppTabs } from '@/components/shell/AppTabs';
import { PHONE_TABS } from '@/components/shell/nav';
import { SheetAction } from '@/components/shell/SheetAction';
import { useIsAdmin } from '@/hooks/useAdminData';
import { useInstructorProfile, useIsInstructor } from '@/hooks/useInstructorData';
import { useMyTeacherAccount } from '@/hooks/useTeacherStudio';
import { studentNav } from './StudentSidebar';

const pick = PHONE_TABS.portal;
const tabs = pick.map((h) => studentNav.find((i) => i.href === h)!);
const more = studentNav.filter((i) => !pick.includes(i.href));

/** Navegación del teléfono. */
export const MobileBottomNav = () => {
  const { signOut } = useAuth();
  const { data: isAdmin } = useIsAdmin();
  const { data: isInstructor } = useIsInstructor();
  const { data: profile } = useInstructorProfile();
  const { data: studio } = useMyTeacherAccount();
  return (
    <AppTabs
      tabs={tabs}
      more={more}
      className="md:hidden"
      actions={(close) => (
        <>
          {studio && <SheetAction icon={Presentation} to="/estudio" onClick={close}>Volver a mi estudio</SheetAction>}
          {(isInstructor || profile) && <SheetAction icon={GraduationCap} to="/instructor" onClick={close}>Panel de instructor</SheetAction>}
          {isAdmin && <SheetAction icon={Shield} to="/admin" onClick={close}>Panel de administración</SheetAction>}
          <SheetAction icon={LogOut} onClick={() => { close(); signOut(); }}>Cerrar sesión</SheetAction>
        </>
      )}
    />
  );
};
