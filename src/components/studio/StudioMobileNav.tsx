import { Home, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AppTabs } from '@/components/shell/AppTabs';
import { PHONE_TABS } from '@/components/shell/nav';
import { SheetAction } from '@/components/shell/SheetAction';
import { studioNav } from './StudioSidebar';

const pick = PHONE_TABS.estudio;
const tabs = pick.map((h) => studioNav.find((i) => i.href === h)!);
const more = studioNav.filter((i) => !pick.includes(i.href));

/** Navegación del teléfono. */
export const StudioMobileNav = () => {
  const { signOut } = useAuth();
  return (
    <AppTabs
      tabs={tabs}
      more={more}
      className="md:hidden"
      actions={(close) => (
        <>
          <SheetAction icon={Home} to="/portal" onClick={close}>Ir al portal de alumno</SheetAction>
          <SheetAction icon={LogOut} onClick={() => { close(); signOut(); }}>Cerrar sesión</SheetAction>
        </>
      )}
    />
  );
};
