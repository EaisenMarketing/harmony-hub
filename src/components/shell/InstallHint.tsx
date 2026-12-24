import { useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import logo from '@/assets/logo.webp';
import { Button } from '@/components/ui/button';
import { canInstall, install, isInstalled, needsShareMenu, onInstallChange } from '@/lib/install';

const KEY = 'acorde-install-hint';
const dismissed = () => { try { return localStorage.getItem(KEY) === 'no'; } catch { return false; } };

/** Solo en el teléfono, sin instalar y hasta que la persona lo cierre. */
export const InstallHint = () => {
  const ready = useSyncExternalStore(onInstallChange, canInstall);
  const [hidden, setHidden] = useState(() => dismissed() || isInstalled());
  const share = needsShareMenu();
  if (hidden || (!ready && !share)) return null;

  const close = () => { try { localStorage.setItem(KEY, 'no'); } catch { /* sin almacenamiento, vuelve a salir */ } setHidden(true); };

  return (
    <aside className="md:hidden flex items-center gap-3 rounded-2xl bg-black p-3 text-white">
      <img src={logo} alt="" className="h-11 w-11 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-tight">Ten Acorde Live en tu teléfono</p>
        <p className="mt-0.5 text-sm text-white/75">{ready ? 'Ábrela desde tu pantalla de inicio.' : 'Toca Compartir y luego “Agregar a inicio”.'}</p>
      </div>
      {ready && <Button size="sm" className="bg-[#7ce38b] text-black" onClick={() => install()}>Instalar</Button>}
      <button type="button" aria-label="Cerrar" onClick={close} className="flex h-11 w-9 shrink-0 items-center justify-center text-white/70 active:text-white"><X className="h-5 w-5" /></button>
    </aside>
  );
};
