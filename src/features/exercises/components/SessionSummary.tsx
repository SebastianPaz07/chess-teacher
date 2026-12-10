import { Icon } from '@/components/ui/Icon';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button } from '@/components/ui';
import type { Exercise } from '@/content/schema';
import { themeLabel } from '../themes';
import { celebrate } from '@/features/gamification/components/RewardsCenter';
import { DAILY_GAIN_CAP } from '@/services/game/rating';
import { useGameStore } from '@/store/gameStore';
import type { SessionResult } from './ExerciseSession';
import styles from './SessionSummary.module.css';

interface Props {
  results: SessionResult[];
  title?: string;
  primary: { label: string; onClick?: () => void; to?: string };
  secondary?: { label: string; onClick?: () => void; to?: string };
  /** Repetir ahora los ejercicios fallados */
  onRetryMistakes?: (failed: Exercise[]) => void;
}

export function SessionSummary({ results, title = '¡Sesión terminada!', primary, secondary, onRetryMistakes }: Props) {
  const failed = results.filter((r) => !r.result.success || r.result.mistakes > 0);
  const solved = results.filter((r) => r.result.success).length;
  const clean = results.filter((r) => r.result.success && r.result.mistakes === 0).length;
  const dispatch = useGameStore((g) => g.dispatch);
  const flushed = useRef(false);
  const capped = useGameStore((g) => (g.daily.ratingNet ?? 0) >= DAILY_GAIN_CAP);
  const [ratingChange, setRatingChange] = useState<{ gain: number; loss: number; delta: number; rating: number } | null>(null);
  // El rating se aplica ahora, al final: suma lo ganado y resta lo perdido de golpe
  useEffect(() => {
    if (flushed.current) return;
    flushed.current = true;
    const r = dispatch({ type: 'RATING_FLUSH' }).find((x) => x.kind === 'rating');
    if (r && r.kind === 'rating') setRatingChange(r);
  }, [dispatch]);
  useEffect(() => {
    if (results.length && solved / results.length >= 0.6) celebrate('small');
  }, [results.length, solved]);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={styles.medal}>
          <Icon name={solved === results.length ? 'trophy' : solved > 0 ? 'strength' : 'books'} />
        </span>
        <h1>{title}</h1>
      </header>

      <dl className={styles.stats}>
        <div>
          <dt>Resueltos</dt>
          <dd className={styles.good}>
            {solved}/{results.length}
          </dd>
        </div>
        <div>
          <dt>A la primera</dt>
          <dd>{clean}</dd>
        </div>
        <div>
          <dt>A repasar</dt>
          <dd className={failed.length ? styles.bad : undefined}>{failed.length}</dd>
        </div>
      </dl>

      {ratingChange && (
        <motion.div className={styles.panel} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
          <span className={styles.label}>Tu puntaje</span>
          <span className={styles.rating}>
            {ratingChange.rating}
            <small className={ratingChange.delta >= 0 ? styles.good : styles.bad}>
              {ratingChange.delta >= 0 ? '+' : '−'}
              {Math.abs(ratingChange.delta)}
            </small>
          </span>
        </motion.div>
      )}
      {capped && <p className={styles.note}>Máximo de hoy alcanzado (+{DAILY_GAIN_CAP}).</p>}

      {failed.length > 0 && (
        <section className={styles.panel} aria-label="Para repasar">
          <span className={styles.label}>Para repasar</span>
          <ul className={styles.list}>
            {failed.map(({ exercise: ex, result }) => (
              <li key={ex.id}>
                <strong>{ex.title ?? themeLabel(ex.themes[0])}</strong>
                <Badge tone={result.success ? 'accent' : 'danger'}>{result.success ? 'Con errores' : 'Fallado'}</Badge>
              </li>
            ))}
          </ul>
          {onRetryMistakes && (
            <Button block variant="secondary" icon="review" onClick={() => onRetryMistakes(failed.map((f) => f.exercise))}>
              Repasar ahora
            </Button>
          )}
        </section>
      )}

      <Button size="lg" block onClick={primary.onClick} to={primary.to}>
        {primary.label}
      </Button>
      {secondary && (
        <Button variant="ghost" onClick={secondary.onClick} to={secondary.to}>
          {secondary.label}
        </Button>
      )}
    </div>
  );
}
