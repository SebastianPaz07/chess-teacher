import { useState } from 'react';
import { BoardStepper, LineTrainer, type LineResult } from '@/components/chess';
import { Button, Card, Tabs } from '@/components/ui';
import { BoardTip } from '@/components/ui/BoardTip';
import { trapXp } from '@/services/game/xp';
import { useGameStore } from '@/store/gameStore';
import { useProgressStore } from '@/store/progressStore';

interface PlayTrapProps {
  id: string;
  moves: string[];
  fen?: string;
  side: 'w' | 'b';
  notes?: Record<string, string>;
  /** Idea que se muestra mientras se estudia */
  idea: string;
  onNext?: () => void;
}

/** Ver la jugada y repetirla de memoria. Remontar con `key` al cambiar de puzzle. */
export function PlayTrap({ id, moves, fen, side, notes, idea, onNext }: PlayTrapProps) {
  const [mode, setMode] = useState<'ver' | 'repetir'>('ver');
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ clean: boolean; xp: number } | null>(null);
  const dispatch = useGameStore((s) => s.dispatch);

  const go = (m: 'ver' | 'repetir') => {
    setMode(m);
    setResult(null);
    setRound((x) => x + 1);
  };

  const onFinish = (r: LineResult) => {
    const clean = r.mistakes === 0 && !r.helped;
    const { traps, recordTrap } = useProgressStore.getState();
    const xp = trapXp(traps[id], clean);
    recordTrap(id, clean);
    dispatch({ type: 'TRAP_TRAINED', id, xp });
    setResult({ clean, xp });
  };

  return (
    <div className="stack" style={{ width: '100%', maxWidth: 640 }}>
      <Tabs
        size="sm"
        value={mode}
        onChange={go}
        items={[
          { value: 'ver', label: '1. Ver', icon: 'eye' },
          { value: 'repetir', label: '2. Repetir', icon: 'target' },
        ]}
      />
      {mode === 'ver' ? (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Juegas con {side === 'w' ? 'blancas' : 'negras'}. {idea}
          </p>
          <BoardStepper key={round} fen={fen} moves={moves} notes={notes} orientation={side === 'w' ? 'white' : 'black'} />
          <Button onClick={() => go('repetir')}>Ya la entendí: repetirla</Button>
        </>
      ) : (
        <LineTrainer key={round} fen={fen} moves={moves} side={side} autoHint={false} onFinish={onFinish} />
      )}
      {!result && <BoardTip what="línea" />}
      {result && (
        <Card tone={result.clean ? 'success' : 'accent'} icon={result.clean ? 'trophy' : 'check'} title={result.clean ? '¡De memoria y sin ayuda!' : 'Completada, aún no dominada'}>
          <p className="muted">
            {result.xp > 0 ? `+${result.xp} puntos. ` : 'Este ya te había dado sus puntos. '}
            {!result.clean && 'Repítela sin errores ni ayuda para dominarla.'}
          </p>
          <div className="row">
            <Button variant="secondary" onClick={() => go('repetir')}>
              Repetir
            </Button>
            {onNext && (
              <Button onClick={onNext} icon="next">
                Siguiente
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
