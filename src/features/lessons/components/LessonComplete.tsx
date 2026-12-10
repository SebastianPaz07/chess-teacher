import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { Button } from '@/components/ui';
import { Icon } from '@/components/ui/Icon';
import type { Lesson } from '@/content/schema';
import styles from '@/features/exercises/components/SessionSummary.module.css';
import { celebrate } from '@/features/gamification/components/RewardsCenter';

export interface LessonSummary {
  stars: number;
  mistakes: number;
  xp: number;
  graded: number;
  combo: number;
}

interface Props {
  lesson: Lesson;
  summary: LessonSummary;
  onContinue: () => void;
  continueLabel: string;
  onRetry: () => void;
}

/** Resumen al terminar la lección, con el mismo estilo que el de los ejercicios. */
export function LessonComplete({ lesson, summary, onContinue, continueLabel, onRetry }: Props) {
  useEffect(() => celebrate(summary.stars === 3 ? 'big' : 'small'), [summary.stars]);
  const accuracy = summary.graded ? Math.round((Math.max(0, summary.graded - summary.mistakes) / summary.graded) * 100) : 100;

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <span className={styles.medal}>
          <Icon name="trophy" />
        </span>
        <h1>¡Lección completada!</h1>
        <p className={styles.note}>{lesson.title}</p>
      </header>

      <dl className={styles.stats}>
        <div>
          <dt>XP</dt>
          <dd className={styles.good}>+{summary.xp}</dd>
        </div>
        <div>
          <dt>Precisión</dt>
          <dd>{accuracy}%</dd>
        </div>
        <div>
          <dt>Errores</dt>
          <dd className={summary.mistakes ? styles.bad : undefined}>{summary.mistakes}</dd>
        </div>
      </dl>

      <div className={styles.panel}>
        <span className={styles.label}>Tus estrellas</span>
        <span className={styles.rating} aria-label={`${summary.stars} de 3 estrellas`}>
          {[1, 2, 3].map((i) => (
            <motion.span
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 + i * 0.2, type: 'spring', stiffness: 260 }}
              style={{ filter: i <= summary.stars ? 'none' : 'grayscale(1) opacity(0.3)' }}
            >
              <Icon name="star" weight="fill" color="var(--color-accent)" />
            </motion.span>
          ))}
        </span>
      </div>

      <Button size="lg" block onClick={onContinue}>
        {continueLabel}
      </Button>
      {summary.stars < 3 && (
        <Button variant="ghost" onClick={onRetry}>
          Repetir por 3 estrellas
        </Button>
      )}
    </div>
  );
}
