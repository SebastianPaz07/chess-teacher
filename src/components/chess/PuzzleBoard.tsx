import { useEffect, type ReactNode } from 'react';
import { Badge, Button } from '@/components/ui';
import { toSpanishSan } from '@/services/chess/chessUtils';
import { ChessBoard } from './ChessBoard';
import { usePuzzle, type PuzzleResult } from './usePuzzle';
import styles from './PuzzleBoard.module.css';

interface PuzzleBoardProps {
  fen: string;
  solution: string[];
  prompt?: ReactNode;
  /** Título grande sobre el tablero y, a la derecha, una guía (p. ej. «Ejercicio 2/5») */
  heading?: { title: ReactNode; aside: ReactNode };
  maxMistakes?: number;
  onFinish?: (r: PuzzleResult) => void;
  onMistake?: (mistakes: number) => void;
  onCorrect?: () => void;
  /** El alumno pidió la pista */
  onHint?: () => void;
  showHelp?: boolean;
  maxWidth?: number;
  footer?: ReactNode;
}

/** Tablero de ejercicio reutilizable (lecciones, práctica, repaso, rush, test). */
export function PuzzleBoard({ fen, solution, prompt, heading,maxMistakes, onFinish, onMistake, onCorrect, onHint, showHelp = true, maxWidth, footer }: PuzzleBoardProps) {
  const p = usePuzzle({ fen, solution, maxMistakes, onFinish, onMistake, onCorrect });
  const toMove = p.playerColor === 'w' ? 'Juegan blancas' : 'Juegan negras';
  const { nav } = p;
  const askHint = () => {
    p.hint();
    onHint?.();
  };

  // Flechas del teclado para revisar el ejercicio terminado
  useEffect(() => {
    if (!nav.enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowLeft') nav.prev();
      else if (e.key === 'ArrowRight') nav.next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nav]);

  const top = (
    <div className={styles.top}>
      <Badge tone={p.playerColor === 'w' ? 'neutral' : 'primary'} icon={p.playerColor === 'w' ? 'piece-pawn-w' : 'piece-pawn'}>
        {toMove}
      </Badge>
      {prompt && <span className={styles.prompt}>{prompt}</span>}
      {heading && <span className={`${styles.aside} num`}>{heading.aside}</span>}
    </div>
  );

  return (
    <div className={styles.wrap}>
      {!heading && top}
      <ChessBoard
        header={
          heading && (
            <div className={styles.heading}>
              <h1 className={styles.title}>{heading.title}</h1>
              {top}
            </div>
          )
        }
        fen={p.position}
        orientation={p.orientation}
        onMove={p.isPlayerTurn && !nav.enabled ? p.onMove : undefined}
        lastMove={p.lastMove}
        flash={p.flash}
        maxWidth={maxWidth}
        highlights={p.hintSquare ? { [p.hintSquare]: 'rgba(224, 165, 38, 0.65)' } : undefined}
        arrows={p.solutionArrow ? [[...p.solutionArrow, 'rgb(192, 57, 43)']] : undefined}
        // Terminado el ejercicio, se pueden probar otras jugadas desde cualquier punto
        explorable={nav.enabled || p.status !== 'playing'}
        footer={
          nav.enabled && (
            <div className={styles.nav} role="group" aria-label="Revisar jugadas">
              <Button size="sm" variant="ghost" icon="skip-back" onClick={nav.first} disabled={nav.index === 0} aria-label="Posición inicial" />
              <Button size="sm" variant="secondary" icon="prev" onClick={nav.prev} disabled={nav.index === 0} aria-label="Jugada anterior" />
              <span className={styles.navCount}>
                {nav.index === 0 ? 'Inicio' : toSpanishSan(p.frames[nav.index]?.san ?? '')} · {nav.index}/{nav.total}
              </span>
              <Button size="sm" variant="secondary" icon="next" onClick={nav.next} disabled={nav.index === nav.total} aria-label="Jugada siguiente" />
              <Button size="sm" variant="ghost" icon="skip-forward" onClick={nav.last} disabled={nav.index === nav.total} aria-label="Posición final" />
            </div>
          )
        }
      />


      {p.stuck && (
        <div className={styles.stuck} role="status" aria-live="polite">
          <p className={styles.stuckText}>
            <strong>Esa no es la mejor.</strong> Tómate tu tiempo: no hay prisa.
          </p>
          <div className={styles.help}>
            <Button size="sm" variant="secondary" onClick={p.keepThinking}>
              Seguir pensando
            </Button>
            {showHelp && (
              <Button size="sm" variant="secondary" icon="hint" onClick={askHint}>
                Pista
              </Button>
            )}
            {showHelp && (
              <Button size="sm" variant="ghost" onClick={p.playNext}>
                Mostrar la jugada
              </Button>
            )}
          </div>
        </div>
      )}

      {p.bookLine && (
        <p className={styles.engine} role="status">
          <strong>¡Otro mate también vale!</strong> Solución del ejercicio: {p.bookLine.map(toSpanishSan).join(' ')}
        </p>
      )}

      {showHelp && p.status === 'playing' && !p.stuck && (
        <div className={styles.help}>
          <Button size="sm" variant="secondary" icon="hint" onClick={askHint}>
            Pista
          </Button>
          <Button size="sm" variant="ghost" onClick={p.reveal}>
            Ver solución
          </Button>
        </div>
      )}

      {footer}
    </div>
  );
}
