import { BoardStepper } from '@/components/chess';
import { Button } from '@/components/ui';
import { RichText } from '@/components/ui/RichText';
import type { Step } from '@/content/schema';
import type { StepViewProps } from './stepRegistry';
import { LessonAction } from './LessonAction';
import styles from './steps.module.css';

export function BoardDemoStepView({ step, onDone }: StepViewProps<Extract<Step, { type: 'board-demo' }>>) {
  const hasMoves = step.moves.length > 0;
  return (
    <div className={styles.split}>
      <div className={styles.board}>
        {hasMoves && (
          <div className={styles.intro}>
            {step.title && <h2 className={styles.gameTitle}>{step.title}</h2>}
            <p>Dale a «Reproducir» y analiza con calma. Si puedes, juega las jugadas en un tablero físico.</p>
          </div>
        )}
        <BoardStepper fen={step.fen} moves={step.moves} notes={step.notes} arrows={step.arrows} maxWidth={440} playable={hasMoves} />
      </div>
      <div className={styles.text}>
        {!hasMoves && step.title && <h2>{step.title}</h2>}
        {step.body && <RichText text={step.body} />}
        <LessonAction>
          <Button size="md" block onClick={onDone}>
            Continuar
          </Button>
        </LessonAction>
      </div>
    </div>
  );
}
