import { Home, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AppTabs } from '@/components/shell/AppTabs';
import { PHONE_TABS } from '@/components/shell/nav';
import { SheetAction } from '@/components/shell/SheetAction';
import { adminNav } from './AdminSidebar';

const pick = PHONE_TABS.admin;
const tabs = pick.map((h) => adminNav.find((i) => i.href === h)!);
const more = adminNav.filter((i) => !pick.includes(i.href));

/** Navegación del teléfono. */
export const AdminMobileNav = () => {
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
