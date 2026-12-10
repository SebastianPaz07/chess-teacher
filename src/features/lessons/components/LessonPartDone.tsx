import { Button } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import styles from '@/features/exercises/components/SessionSummary.module.css';

interface Props {
  /** Pasos hechos hoy: [from, to) */
  from: number;
  to: number;
  total: number;
  /** Siguiente paso pendiente del plan, si queda alguno */
  next: { to: string; title: string } | null;
  onKeepGoing: () => void;
}

/**
 * Fin de la parte de hoy de una lección larga, con el estilo del resumen de ejercicios.
 * Si no queda nada más en el plan, ya cumplió su tiempo: terminar la lección es lo que falta.
 */
export function LessonPartDone({ from, to, total, next, onKeepGoing }: Props) {
  const left = total - to;
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={styles.medal}>
          <Icon name="check" />
        </span>
        <h1>{next ? '¡Parte de la lección lista!' : '¡Cumpliste tu tiempo de hoy!'}</h1>
      </header>

      <dl className={styles.stats}>
        <div>
          <dt>Pasos de hoy</dt>
          <dd className={styles.good}>{to - from}</dd>
        </div>
        <div>
          <dt>Por hacer</dt>
          <dd>{left}</dd>
        </div>
        <div>
          <dt>En total</dt>
          <dd>{total}</dd>
        </div>
      </dl>

      <p className={styles.note}>
        {next ? 'Tu plan de hoy sigue. El resto de la lección quedó guardado.' : 'Aún falta parte de esta lección. Termínala ahora o sigue otro día.'}
      </p>

      {next ? (
        <>
          <Button size="lg" block to={next.to}>
            Continuar con: {next.title}
          </Button>
          <Button variant="ghost" onClick={onKeepGoing}>
            Terminar la lección ahora
          </Button>
        </>
      ) : (
        <>
          <Button size="lg" block onClick={onKeepGoing}>
            Terminar la lección
          </Button>
          <Button variant="ghost" to="/">
            Dejarlo por hoy
          </Button>
        </>
      )}
    </div>
  );
}
