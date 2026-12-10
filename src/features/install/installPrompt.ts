/**
 * Instalación como PWA. Se importa desde main.tsx porque Chrome dispara
 * `beforeinstallprompt` muy temprano, antes de que se monte la interfaz.
 */
import { create } from 'zustand';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type Platform = 'ios' | 'android' | 'other';

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;

// El iPad moderno se presenta como Mac: se distingue por la pantalla táctil
export const platform: Platform =
  /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'other';

/** Navegador interno de WhatsApp, Instagram, etc.: desde ahí no se puede instalar. */
export const inAppBrowser = /WhatsApp|Instagram|FBAN|FBAV|Line\/|; wv\)/.test(ua);

export const isInstalled = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);

export const useInstallStore = create<{ event: InstallEvent | null; installed: boolean }>(() => ({
  event: null,
  installed: isInstalled(),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    useInstallStore.setState({ event: e as InstallEvent });
  });
  window.addEventListener('appinstalled', () => useInstallStore.setState({ event: null, installed: true }));
}

export async function install() {
  const { event } = useInstallStore.getState();
  if (!event) return;
  await event.prompt();
  await event.userChoice;
  // El evento solo sirve una vez
  useInstallStore.setState({ event: null });
}
