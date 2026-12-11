import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BoardStepper, LineTrainer } from '@/components/chess';
import { Badge, Button, Card, Loader } from '@/components/ui';
import { getTrap } from '@/content/traps';
import { PositionBuilder } from '@/features/memory/PositionBuilder';
import { compare, fromFen, type Placement } from '@/features/memory/position';
import { SetupBoard } from '@/features/memory/SetupBoard';
import { resolveFen } from '@/services/chess/chessUtils';
import type { ChallengeKind } from '@/services/club';
import { formatMs } from '../format';
import { useExercisesByIds, type RunResult } from './ChallengeRunner';

interface Props {
  puzzleIds: string[];
  kind: ChallengeKind;
  intro: ReactNode;
  side?: ReactNode;
  onDone: (r: RunResult) => void;
}

const NO_IDS: string[] = [];

/**
 * Reto de memoria: cada ronda se estudia y se reproduce sin ayudas.
 * - posiciones: puntúa cada pieza bien puesta.
 * - jugadas: puntúa cada secuencia repetida sin errores.
 * El tiempo cuenta tanto al memorizar como al reproducir.
 */
export function MemoryRunner({ puzzleIds, kind, intro, side, onDone }: Props) {
  const positions = kind === 'posiciones';
  const exercises = useExercisesByIds(positions ? puzzleIds : NO_IDS);
  const traps = positions ? [] : puzzleIds.flatMap((id) => getTrap(id) ?? []);
  const rounds = positions ? (exercises?.length ?? 0) : traps.length;
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [studying, setStudying] = useState(true);
  const [answer, setAnswer] = useState<Placement>({});
  const [elapsed, setElapsed] = useState(0);
  const score = useRef({ solved: 0, mistakes: 0 });
  const startedAt = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    if (!started) return;
    const t = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 250);
    return () => clearInterval(t);
  }, [started]);

  if (positions && !exercises) return <Loader label="Preparando las posiciones…" />;
  if (!rounds) return <p className="muted">No se encontraron los ejercicios de este reto.</p>;

  if (!started)
    return (
      <div className="stack" style={{ maxWidth: 620, margin: '0 auto', width: '100%' }}>
        {intro}
        <Card>
          <ul style={{ margin: '0 0 var(--space-4)', paddingLeft: 20 }}>
            <li>{rounds} rondas: primero memorizas y luego lo haces tú, sin ayudas.</li>
            <li>{positions ? 'Cada pieza bien puesta suma. Las que sobran o están mal cuentan como fallo.' : 'Cada secuencia repetida sin errores suma un acierto.'}</li>
            <li>Si empatan, gana quien falle menos y luego quien tarde menos.</li>
            <li>Solo se puede jugar una vez: busca un momento tranquilo.</li>
          </ul>
          <Button
            size="lg"
            block
            icon="play"
            onClick={() => {
              startedAt.current = Date.now();
              setStarted(true);
            }}
          >
            Empezar
          </Button>
        </Card>
      </div>
    );

  const next = (solved: number, mistakes: number) => {
    score.current = { solved: score.current.solved + solved, mistakes: score.current.mistakes + mistakes };
    if (index + 1 < rounds) {
      setIndex(index + 1);
      setStudying(true);
      setAnswer({});
    } else if (!finished.current) {
      finished.current = true;
      onDone({ ...score.current, timeMs: Math.round(Date.now() - startedAt.current) });
    }
  };

  let content: ReactNode;
  if (positions) {
    const fen = exercises![index].fen;
    const target = fromFen(fen);
    const orientation = resolveFen(fen).split(' ')[1] === 'b' ? 'black' : 'white';
    content = studying ? (
      <>
        <SetupBoard id="memorizar" position={target} orientation={orientation} />
        <Button onClick={() => setStudying(false)}>Ya la memoricé</Button>
      </>
    ) : (
      <PositionBuilder
        key={index}
        answer={answer}
        setAnswer={setAnswer}
        orientation={orientation}
        onCheck={(placed) => {
          const r = compare(target, placed);
          next(r.correct, r.missing.length + r.wrong.length + r.extra.length);
        }}
      />
    );
  } else {
    const t = traps[index];
    content = studying ? (
      <>
        <p className="muted" style={{ margin: 0 }}>
          Juegas con {t.side === 'w' ? 'blancas' : 'negras'}. Avanza y memoriza la secuencia.
        </p>
        <BoardStepper key={index} moves={t.moves} orientation={t.side === 'w' ? 'white' : 'black'} />
        <Button onClick={() => setStudying(false)}>Ya la memoricé</Button>
      </>
    ) : (
      <>
        <LineTrainer key={index} moves={t.moves} side={t.side} autoHint={false} noHelp onFinish={(r) => window.setTimeout(() => next(r.mistakes === 0 ? 1 : 0, r.mistakes), 700)} />
        {/* Sin salida no habría forma de terminar si se olvida una jugada */}
        <Button variant="ghost" onClick={() => next(0, 1)}>
          No la recuerdo: pasar
        </Button>
      </>
    );
  }

  return (
    <div className="stack" style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
      <div className="row">
        <Badge icon="clock">{formatMs(elapsed)}</Badge>
        <Badge tone="neutral">
          Ronda {index + 1}/{rounds}
        </Badge>
        <Badge tone="primary">{studying ? 'Memoriza' : 'Tu turno'}</Badge>
      </div>
      {content}
      {side}
    </div>
  );
}
