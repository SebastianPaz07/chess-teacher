import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, Card } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import { clubRepo } from '@/services/club';
import { isInstalled } from '@/features/install/installPrompt';
import { useAuthStore } from '@/store/authStore';
import { useClubStore } from '@/store/clubStore';
import styles from '@/features/club/club.module.css';

type Mode = 'link' | 'password';
type Step = 'form' | 'sent-link' | 'sent-confirm' | 'sent-reset';

/** Respaldo por si el enlace del correo vuelve a /entrar sin destino: aquí se recuerda a dónde iba el usuario */
const NEXT_KEY = 'chess-teacher:next-after-confirm';

/** Si el enlace del correo caducó o ya se usó, Supabase lo avisa en la dirección */
const linkError = () =>
  new URLSearchParams(window.location.hash.slice(1)).has('error_code') ? 'Ese enlace caducó o ya se usó. Pide uno nuevo.' : null;

/**
 * Entrar: enlace mágico por correo o correo + contraseña (Supabase Auth).
 * Si Supabase no está configurado, queda el modo demo (el "correo" se simula).
 */
export function LoginPage() {
  const [params] = useSearchParams();
  const [pendingNext] = useState(() => localStorage.getItem(NEXT_KEY));
  const next = params.get('next') || pendingNext || '/club';
  const recovering = params.get('recuperar') === '1';
  // Viene de armar su plan: puede seguir sin cuenta, salvo que entre por una invitación a un club
  const fromStart = params.get('inicio') === '1';
  const forced = next.startsWith('/unirse/') || next.startsWith('/crear-club/');
  const navigate = useNavigate();
  const auth = useAuthStore();
  const clubStatus = useClubStore((s) => s.status);
  const refresh = useClubStore((s) => s.refresh);
  const wantsSignup = params.get('registro') === '1';
  // «Ya tengo cuenta» (app recién instalada): con contraseña se entra aquí mismo, el enlace abriría el navegador
  const [mode, setMode] = useState<Mode>(wantsSignup || params.get('cuenta') === '1' || isInstalled() ? 'password' : 'link');
  const [creating, setCreating] = useState(wantsSignup);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError);
  const [resent, setResent] = useState(false);
  const [code, setCode] = useState('');

  useEffect(() => {
    void useAuthStore.getState().init();
  }, []);

  const clubReady = clubStatus !== 'loading' && clubStatus !== 'signed-out';
  const signedIn = auth.enabled ? auth.status === 'signed-in' && clubReady : clubReady;
  useEffect(() => {
    if (signedIn) localStorage.removeItem(NEXT_KEY);
  }, [signedIn]);

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submitLink = (e: FormEvent) => {
    e.preventDefault();
    void guard(async () => {
      // Una invitación no se puede perder: viaja en el enlace (sirve en otro navegador) y queda guardada aquí
      if (forced) localStorage.setItem(NEXT_KEY, next);
      else localStorage.removeItem(NEXT_KEY);
      if (auth.enabled) await auth.signInWithMagicLink(email, forced ? next : undefined);
      else if (import.meta.env.DEV) await clubRepo.requestMagicLink(email);
      else throw new Error('Esta versión aún no está conectada al servicio de correo (faltan las variables VITE_SUPABASE_* en el despliegue).');
      setStep('sent-link');
    });
  };

  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    void guard(async () => {
      const active = creating ? await auth.signUp(email, password, forced ? next : undefined) : await auth.signInWithPassword(email, password);
      if (!active) {
        localStorage.setItem(NEXT_KEY, next);
        setResent(false);
        setStep('sent-confirm');
      }
    });
  };

  const resend = () => {
    void guard(async () => {
      await auth.resendConfirmation(email, forced ? next : undefined);
      setResent(true);
    });
  };

  const submitCode = (e: FormEvent) => {
    e.preventDefault();
    void guard(() => auth.verifyCode(email, code));
  };

  const forgot = () => {
    if (!email) return setError('Escribe tu correo arriba y vuelve a pulsar.');
    void guard(async () => {
      await auth.resetPassword(email);
      setStep('sent-reset');
    });
  };

  const savePassword = (e: FormEvent) => {
    e.preventDefault();
    void guard(async () => {
      await auth.updatePassword(password);
      navigate(next, { replace: true });
    });
  };

  const openDemoLink = async () => {
    setBusy(true);
    await clubRepo.confirmMagicLink(email);
    await refresh();
    navigate(next, { replace: true });
  };

  const header = <PageHeader icon="users" eyebrow="Club de ajedrez" title="Entra a tu club" subtitle="Practica con tus compañeros: rankings, rachas, retos y una meta semanal entre todos." />;
  const errorLine = error && <p style={{ color: 'var(--color-danger)', margin: 0 }}>{error}</p>;
  const emailField = (
    <label className={styles.field}>
      <span>Tu correo</span>
      <input type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@correo.com" />
    </label>
  );

  // También cubre la pestaña que esperaba mientras el correo se confirmaba en otra
  if (signedIn && step !== 'sent-reset' && !recovering) return <Navigate to={next} replace />;

  // Llegó desde el enlace de "olvidé mi contraseña"
  if (recovering && auth.status === 'signed-in') {
    return (
      <div className={styles.auth}>
        {header}
        <Card title="Nueva contraseña" icon="shield">
          <form className="stack" onSubmit={savePassword}>
            <label className={styles.field}>
              <span>Nueva contraseña</span>
              <input type="password" autoComplete="new-password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {errorLine}
            <Button type="submit" size="lg" block loading={busy}>
              Guardar contraseña
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  if (step !== 'form') {
    const text = {
      'sent-link': 'Ábrelo desde este dispositivo para entrar.',
      'sent-confirm': 'Ábrelo para confirmar que el correo es tuyo: volverás a la app con la sesión iniciada. Las próximas veces entras solo con tu correo y contraseña.',
      'sent-reset': 'Ábrelo para elegir una contraseña nueva.',
    }[step];
    return (
      <div className={styles.auth}>
        {header}
        <Card tone="primary" icon="envelope" title={step === 'sent-confirm' ? 'Confirma tu correo' : 'Revisa tu correo'} subtitle={`Enviamos un enlace a ${email}.`}>
          <div className="stack">
            <p style={{ margin: 0 }}>{text}</p>
            <p className="muted" style={{ margin: 0 }}>
              ¿No lo ves? Puede haber llegado a <strong>spam</strong> o correo no deseado: revisa esa carpeta.
            </p>
            {import.meta.env.DEV && !auth.enabled && clubRepo.isDemo && (
              <>
                <p className={styles.demo}>
                  <Icon name="flask" /> Modo demo: todavía no hay servidor de correo. Pulsa el botón para simular que abriste el enlace.
                </p>
                <Button size="lg" block onClick={openDemoLink} loading={busy}>
                  Abrir el enlace (demo)
                </Button>
              </>
            )}
            {step === 'sent-link' && auth.enabled && (
              <form className="stack" onSubmit={submitCode}>
                <label className={styles.field}>
                  <span>¿Estás en la app instalada? Escribe el código del correo</span>
                  <input inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
                </label>
                {errorLine}
                <Button type="submit" block loading={busy} disabled={code.trim().length < 6}>
                  Entrar con el código
                </Button>
              </form>
            )}
            {step === 'sent-confirm' && (
              <>
                {errorLine}
                <Button variant="ghost" onClick={resend} loading={busy} disabled={resent}>
                  {resent ? 'Correo reenviado' : 'Reenviar el correo'}
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                // Al volver desde la confirmación ya toca entrar, no crear otra cuenta
                if (step === 'sent-confirm') setCreating(false);
                setError(null);
                setStep('form');
              }}
            >
              Volver
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.auth}>
      {header}
      <Card>
        {auth.enabled && (
          <div className={styles.modes}>
            <Button variant={mode === 'link' ? 'primary' : 'ghost'} size="sm" onClick={() => setMode('link')}>
              Enlace por correo
            </Button>
            <Button variant={mode === 'password' ? 'primary' : 'ghost'} size="sm" onClick={() => setMode('password')}>
              Correo y contraseña
            </Button>
          </div>
        )}
        {mode === 'link' || !auth.enabled ? (
          <form className="stack" onSubmit={submitLink}>
            {emailField}
            {errorLine}
            <Button type="submit" size="lg" block icon="envelope" loading={busy}>
              Enviarme el enlace
            </Button>
            <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
              Sin contraseña: te enviamos un enlace para entrar. Tu progreso sigue guardado en este dispositivo aunque no entres.
            </p>
          </form>
        ) : (
          <form className="stack" onSubmit={submitPassword}>
            {emailField}
            <label className={styles.field}>
              <span>Contraseña</span>
              <input type="password" autoComplete={creating ? 'new-password' : 'current-password'} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {errorLine}
            <Button type="submit" size="lg" block loading={busy}>
              {creating ? 'Crear mi cuenta' : 'Entrar'}
            </Button>
            <div className="row">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCreating((c) => !c)}>
                {creating ? 'Ya tengo cuenta' : 'Crear una cuenta'}
              </Button>
              {!creating && (
                <Button type="button" variant="ghost" size="sm" onClick={forgot}>
                  Olvidé mi contraseña
                </Button>
              )}
            </div>
          </form>
        )}
      </Card>
      {fromStart && !forced && (
        <Button variant="ghost" block onClick={() => navigate(next, { replace: true })}>
          Continuar sin cuenta
        </Button>
      )}
    </div>
  );
}
