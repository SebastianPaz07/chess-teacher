import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Loader } from '@/components/ui';
import { clubRepo } from '@/services/club';
import { useClubStore } from '@/store/clubStore';
import { useSettingsStore } from '@/store/settingsStore';
import { ClubOnboarding } from './ClubOnboarding';
import styles from './club.module.css';

/** Quien llega por invitación y no tiene club entra directo. Si falla, queda el formulario con el motivo. */
function AutoJoin({ code }: { code: string }) {
  const refresh = useClubStore((s) => s.refresh);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    clubRepo
      .joinClub(code)
      .then(refresh)
      .catch(async (e: Error) => {
        // Puede haber entrado aunque fallara el aviso en el muro: se confirma antes de mostrar el error
        await refresh();
        setError(e.message);
      });
  }, [code, refresh]);

  return error ? <ClubOnboarding initialCode={code} initialError={error} /> : <Loader />;
}

/** Enlace de invitación: /unirse/K7PQ2M (se comparte por WhatsApp). */
export function JoinPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const status = useClubStore((s) => s.status);
  const club = useClubStore((s) => s.club);
  const refresh = useClubStore((s) => s.refresh);
  const onboarded = useSettingsStore((s) => s.onboarded);
  const [busy, setBusy] = useState(false);
  const upper = code.toUpperCase();

  if (status === 'loading') return <Loader />;
  if (status === 'signed-out') {
    const here = encodeURIComponent(`/unirse/${upper}`);
    // Quien aún no ha configurado su plan empieza por ahí (calcular el nivel); luego, el correo
    return <Navigate to={onboarded ? `/entrar?next=${here}` : `/empezar?next=${here}`} replace />;
  }
  if (status === 'no-club') return <AutoJoin key={upper} code={upper} />;
  if (status !== 'ready') return <ClubOnboarding initialCode={upper} />;
  if (club?.inviteCode === upper) return <Navigate to="/club" replace />;

  const switchClub = async () => {
    setBusy(true);
    await clubRepo.leaveClub();
    await clubRepo.joinClub(upper);
    await refresh();
    navigate('/club', { replace: true });
  };

  return (
    <div className={styles.auth}>
      <Card tone="accent" icon="users" title={`Invitación al club ${upper}`} subtitle={`Ahora estás en «${club?.name}». Solo puedes pertenecer a un club a la vez.`}>
        <div className="row">
          <Button onClick={switchClub} loading={busy}>
            Cambiarme de club
          </Button>
          <Button variant="ghost" to="/club">
            Quedarme en {club?.name}
          </Button>
        </div>
      </Card>
    </div>
  );
}
