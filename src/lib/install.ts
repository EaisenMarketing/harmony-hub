/** Instalar Acorde Live en la pantalla de inicio del teléfono. */
interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

/** El navegador ofrece la instalación una sola vez, al abrir; hay que guardarla desde el principio. */
export const listenForInstall = () => {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e as InstallEvent; changed(); });
  window.addEventListener('appinstalled', () => { saved = null; changed(); });
};
export const onInstallChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const canInstall = () => saved !== null;
export const install = async () => {
  if (!saved) return;
  await saved.prompt();
  await saved.userChoice;
  saved = null;
  changed();
};

export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
/** Safari de iPhone y iPad no tiene botón de instalar: se hace desde Compartir. */
export const needsShareMenu = () => 'standalone' in navigator && window.matchMedia('(pointer: coarse)').matches;
