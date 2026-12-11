import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, EmptyState } from '@/components/ui';
import { allTraps, getTrap } from '@/content/traps';
import { useProgressStore } from '@/store/progressStore';
import { PlayTrap } from './PlayTrap';

export function TrapPage() {
  const { trapId = '' } = useParams();
  const navigate = useNavigate();
  const trap = getTrap(trapId);
  if (!trap) return <EmptyState title="Jugada no encontrada" action={<Button to="/practica/jugadas">Ver la colección</Button>} />;

  // La siguiente sin dominar; si ya no queda ninguna, el modo sin fin
  const next = () => {
    const done = useProgressStore.getState().traps;
    const from = allTraps.indexOf(trap);
    const rest = [...allTraps.slice(from + 1), ...allTraps.slice(0, from)];
    const pending = rest.find((t) => !done[t.id]?.mastered);
    navigate(pending ? `/practica/jugadas/${pending.id}` : '/practica/jugadas/sin-fin');
  };

  return (
    <div className="stack">
      <PageHeader compact icon="target" title={trap.name} subtitle={trap.opening} />
      <PlayTrap key={trap.id} id={trap.id} moves={trap.moves} side={trap.side} notes={trap.notes} idea={trap.summary} onNext={next} />
    </div>
  );
}
