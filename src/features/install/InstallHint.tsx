import { useEffect, useState } from 'react';
import { Button, Icon, Modal, type IconName } from '@/components/ui';
import { storage, storeKey } from '@/services/storage/localStorageAdapter';
import { inAppBrowser, install, platform, useInstallStore } from './installPrompt';
import styles from './InstallHint.module.css';

const DISMISSED_KEY = storeKey('install-dismissed');
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function Step({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <li className={styles.step}>
      <span className={styles.stepIcon}>
        <Icon name={icon} size={22} />
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Ventana con los pasos para poner la app en la pantalla de inicio. */
export function InstallModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const canPrompt = useInstallStore((s) => s.event !== null) && platform !== 'ios';
  const [copied, setCopied] = useState(false);

  const copy = () => navigator.clipboard?.writeText(window.location.origin).then(() => setCopied(true));

  return (
    <Modal
      open={open}
      onClose={onClose}
      showClose
      size="sm"
      title="Pon ChezzClub en tu inicio ♞"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Ahora no
          </Button>
          {inAppBrowser ? (
            <Button icon="copy" onClick={copy}>
              {copied ? '¡Link copiado!' : 'Copiar link'}
            </Button>
          ) : canPrompt ? (
            <Button onClick={() => install().then(onClose)}>Instalar</Button>
          ) : (
            <Button onClick={onClose}>Entendido</Button>
          )}
        </>
      }
    >
      <p>Así la abres como una app, con un toque desde tu celular.</p>
      {inAppBrowser ? (
        <ol className={styles.steps}>
          <Step icon="external">
            Estás dentro de otra app. Abre este link en <strong>{platform === 'ios' ? 'Safari' : 'Chrome'}</strong>.
          </Step>
          <Step icon="copy">Cópialo aquí abajo y pégalo en el navegador.</Step>
        </ol>
      ) : platform === 'ios' ? (
        <ol className={styles.steps}>
          <Step icon="ios-share">
            Toca <strong>Compartir</strong> en la barra del navegador (si no lo ves, está en el menú <strong>···</strong>).
          </Step>
          <Step icon="user-plus">
            Elige <strong>«Agregar a inicio»</strong>.
          </Step>
          <Step icon="check">
            Toca <strong>Agregar</strong>. ¡Listo!
          </Step>
        </ol>
      ) : canPrompt ? (
        <p>
          Toca <strong>Instalar</strong> y listo.
        </p>
      ) : (
        <ol className={styles.steps}>
          <Step icon="dots-vertical">
            Abre el menú <strong>⋮</strong> del navegador.
          </Step>
          <Step icon="home">
            Elige <strong>«Agregar a la pantalla principal»</strong> o <strong>«Instalar app»</strong>.
          </Step>
          <Step icon="check">Confirma. ¡Listo!</Step>
        </ol>
      )}
    </Modal>
  );
}

const snoozed = () => Date.now() - Number(storage.getItem(DISMISSED_KEY) ?? 0) < SNOOZE_MS;

/** Aviso automático: solo en celular, sin instalar y en las pantallas de llegada. */
export function InstallHint({ active }: { active: boolean }) {
  const installed = useInstallStore((s) => s.installed);
  const [open, setOpen] = useState(false);
  const eligible = active && !installed && platform !== 'other';

  useEffect(() => {
    if (!eligible || snoozed()) return;
    // Un momento de espera: que primero se vea la app (y llegue el evento de Chrome)
    const t = window.setTimeout(() => setOpen(true), 2500);
    return () => window.clearTimeout(t);
  }, [eligible]);

  const close = () => {
    storage.setItem(DISMISSED_KEY, String(Date.now()));
    setOpen(false);
  };

  return <InstallModal open={open && eligible} onClose={close} />;
}
