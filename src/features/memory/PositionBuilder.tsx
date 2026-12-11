import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { PieceScene } from '@/components/illustrations/PieceScene';
import { Button } from '@/components/ui';
import { parsePlacement, PIECE_NAMES, type Color, type PlacementCommand } from '@/components/voice/parsers';
import { VoiceInput } from '@/components/voice/VoiceInput';
import type { Placement } from './position';
import { SetupBoard } from './SetupBoard';

const PIECES = ['K', 'Q', 'R', 'B', 'N', 'P'];
const NAMES: Record<string, string> = { K: 'rey', Q: 'dama', R: 'torre', B: 'alfil', N: 'caballo', P: 'peón' };
const ERASE = 'borrar';

function describe(c: PlacementCommand) {
  if (c.type === 'check') return 'comprobar';
  if (c.type === 'erase') return `borrar ${c.square}`;
  const name = PIECE_NAMES[c.piece[1].toLowerCase() as keyof typeof PIECE_NAMES];
  return `${name} ${c.piece[0] === 'w' ? '(blancas)' : '(negras)'} → ${c.square}`;
}

interface Props {
  answer: Placement;
  setAnswer: Dispatch<SetStateAction<Placement>>;
  orientation: 'white' | 'black';
  /** Recibe lo colocado, incluido lo que acaba de dictarse */
  onCheck: (answer: Placement) => void;
}

/** Armar una posición: tocando, arrastrando o dictando por voz. */
export function PositionBuilder({ answer, setAnswer, orientation, onCheck }: Props) {
  const [tool, setTool] = useState('wK');
  const [voiceColor, setVoiceColor] = useState<Color>('w');
  const answerRef = useRef(answer);
  answerRef.current = answer;

  const place = (square: string) => {
    setAnswer((a) => {
      const next = { ...a };
      if (tool === ERASE || next[square] === tool) delete next[square];
      else next[square] = tool;
      return next;
    });
  };

  const dictate = (text: string) => {
    const { commands, color } = parsePlacement(text, voiceColor);
    setVoiceColor(color);
    const next = { ...answerRef.current };
    for (const c of commands) {
      if (c.type === 'place') next[c.square] = c.piece;
      else if (c.type === 'erase') delete next[c.square];
    }
    answerRef.current = next;
    setAnswer(next);
    if (commands.some((c) => c.type === 'check')) onCheck(next);
    return commands.map(describe).join(', ') || null;
  };

  return (
    <>
      <SetupBoard id="armar" position={answer} orientation={orientation} onChange={setAnswer} onSquare={place} />
      <div role="group" aria-label="Piezas" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, justifyItems: 'center' }}>
        {['w', 'b'].flatMap((color) =>
          PIECES.map((p) => (
            <button
              key={color + p}
              type="button"
              aria-pressed={tool === color + p}
              aria-label={`${NAMES[p]} ${color === 'w' ? 'blanco' : 'negro'}`}
              onClick={() => setTool(color + p)}
              style={{ padding: 3, cursor: 'pointer', background: 'transparent', borderRadius: 16, border: `3px solid ${tool === color + p ? 'var(--color-primary)' : 'transparent'}` }}
            >
              <PieceScene scene={{ b: color === 'w' ? p : p.toLowerCase() }} size={40} />
            </button>
          )),
        )}
      </div>
      <VoiceInput onText={dictate} hint={`Di «caballo a d4» o «rey negro e8». Color activo: ${voiceColor === 'w' ? 'blancas' : 'negras'}.`} />
      <div className="row">
        <Button variant={tool === ERASE ? 'accent' : 'secondary'} aria-pressed={tool === ERASE} onClick={() => setTool(ERASE)}>
          Borrador
        </Button>
        <Button variant="ghost" onClick={() => setAnswer({})}>
          Vaciar
        </Button>
        <Button onClick={() => onCheck(answerRef.current)}>Comprobar</Button>
      </div>
    </>
  );
}
