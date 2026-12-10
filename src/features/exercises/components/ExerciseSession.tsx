import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { PuzzleBoard, type PuzzleResult } from '@/components/chess';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';
import { PhysicalBoard } from '@/components/ui/BoardTip';
import { RichText } from '@/components/ui/RichText';
import type { Exercise } from '@/content/schema';
import { TeacherBubble, type TeacherMood } from '@/features/gamification/components/TeacherBubble';
import { teacherSays } from '@/features/gamification/teacherMessages';
import { useGameStore } from '@/store/gameStore';
import { useRecordExercise } from '../hooks/useRecordExercise';
import { themeLabel } from '../themes';
import styles from './ExerciseSession.module.css';

export interface SessionResult {
  exercise: Exercise;
  result: PuzzleResult;
}

interface Props {
  exercises: Exercise[];
  context: 'practice' | 'daily' | 'review';
  onComplete: (results: SessionResult[]) => void;
  /** Hook extra por ejercicio (p. ej. calificar tarjeta SM-2 en repaso) */
  onEach?: (ex: Exercise, r: PuzzleResult) => void;
}

/** Sesión de N ejercicios con feedback, rating y combo. */
export function ExerciseSession({ exercises, context, onComplete, onEach }: Props) {
  const record = useRecordExercise();
  const notify = useGameStore((s) => s.notify);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<SessionResult[]>([]);
  const [current, setCurrent] = useState<{ r: PuzzleResult } | null>(null);
  const [teacher, setTeacher] = useState<{ msg: string; mood: TeacherMood }>({ msg: 'Encuentra la mejor jugada.', mood: 'thinking' });
  const [streak, setStreak] = useState(0);
  const won = Boolean(current?.r.success);

  const ex = exercises[index];
  if (!ex) return null;

  const onFinish = (r: PuzzleResult) => {
    const clean = r.success && r.mistakes === 0;
    const s = clean ? streak + 1 : 0;
    // El «¡Ganaste!» sale arriba y de primero, antes de los avisos que genera el ejercicio
    if (r.success) notify({ kind: 'solved', detail: s >= 2 ? `${s} seguidos` : clean && r.hintsUsed === 0 ? 'Perfecto' : undefined });
    record(ex, r, context);
    onEach?.(ex, r);
    setCurrent({ r });
    setResults((prev) => [...prev, { exercise: ex, result: r }]);
    setStreak(s);
    setTeacher(r.success ? { msg: teacherSays(s >= 3 ? 'combo' : 'correct'), mood: s >= 3 ? 'proud' : 'happy' } : { msg: 'Mira la solución con calma: la volverás a ver en tus repasos.', mood: 'oops' });
  };

  const next = () => {
    if (index + 1 >= exercises.length) {
      onComplete([...results]);
      return;
    }
    setIndex(index + 1);
    setCurrent(null);
    setTeacher({ msg: 'Siguiente posición. ¡Concéntrate!', mood: 'thinking' });
    // El ejercicio nuevo empieza arriba, con su título y el tablero
    window.scrollTo(0, 0);
  };

  const last = index + 1 >= exercises.length;

  return (
    <div className={styles.layout} data-fit>
      <div className={styles.boardCol}>
        <AnimatePresence mode="wait">
          <motion.div key={ex.id + index} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <PuzzleBoard
              fen={ex.fen}
              solution={ex.solution}
              heading={{ title: ex.title ?? themeLabel(ex.themes[0]), aside: `Ejercicio ${index + 1}/${exercises.length}` }}
              onFinish={onFinish}
              onMistake={() => setTeacher({ msg: teacherSays('wrong'), mood: 'oops' })}
            />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className={styles.side}>
        <ProgressBar value={(index + (current ? 1 : 0)) / exercises.length} />
        {/* En móvil se ocultan los extras: el ejercicio cabe en la pantalla sin scroll */}
        {!current && (
          <div className={styles.extras}>
            <div className="row">
              <Badge tone="xp">{ex.rating}</Badge>
              {streak >= 2 && <Badge tone="accent" icon="fire">{streak} seguidos</Badge>}
            </div>
            <TeacherBubble message={teacher.msg} mood={teacher.mood} />
            <div className="row">
              {ex.themes.map((t) => (
                <Badge key={t} tone="primary">
                  {t.replace(/-/g, ' ')}
                </Badge>
              ))}
            </div>
            <PhysicalBoard key={ex.id} fen={ex.fen} />
          </div>
        )}
        {current && !won && (
          <motion.div className={styles.extras} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card tone="danger" icon="x-circle" title="No resuelto">
              {ex.explanation && <RichText text={ex.explanation} />}
            </Card>
          </motion.div>
        )}
        {current && (
          <Button block size="lg" icon="arrow-right" onClick={next} className={styles.sideNext}>
            {last ? 'Ver resultados' : won ? 'Continuar' : 'Siguiente'}
          </Button>
        )}
      </div>
      {/* Móvil: el botón para seguir queda fijo, a la vista */}
      {current && (
        <div className={styles.nextBar}>
          <Button block icon="arrow-right" onClick={next}>
            {last ? 'Ver resultados' : won ? 'Continuar' : 'Siguiente'}
          </Button>
        </div>
      )}
    </div>
  );
}
