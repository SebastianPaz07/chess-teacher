import type { Square } from 'chess.js';
import type { CSSProperties } from 'react';
import { Chessboard } from 'react-chessboard';
import { useElementWidth } from '@/hooks/useElementWidth';
import { useViewportHeight } from '@/hooks/useViewportHeight';
import type { Placement } from './position';

interface SetupBoardProps {
  id: string;
  position: Placement;
  orientation: 'white' | 'black';
  /** Sin esto el tablero es de solo lectura */
  onChange?: (next: Placement) => void;
  onSquare?: (square: string) => void;
  highlights?: Record<string, string>;
}

/** Tablero para colocar piezas libremente (sin reglas de jugadas). */
export function SetupBoard({ id, position, orientation, onChange, onSquare, highlights = {} }: SetupBoardProps) {
  const [ref, width, measured] = useElementWidth<HTMLDivElement>();
  const viewportH = useViewportHeight();
  const size = Math.max(0, Math.floor(Math.min(width, 520, Math.max(260, viewportH - 300))));
  const styles: Record<string, CSSProperties> = {};
  for (const [sq, color] of Object.entries(highlights)) styles[sq] = { background: color };

  const move = (from: string, to?: string) => {
    const next = { ...position };
    if (to) next[to] = next[from];
    if (to !== from) delete next[from];
    onChange?.(next);
  };

  return (
    <div ref={ref} style={{ width: '100%' }}>
      {measured && size > 0 && (
        <Chessboard
          id={id}
          position={position as never}
          boardWidth={size}
          boardOrientation={orientation}
          arePiecesDraggable={!!onChange}
          onPieceDrop={(from: Square, to: Square) => {
            move(from, to);
            return true;
          }}
          dropOffBoardAction="trash"
          onPieceDropOffBoard={(from: Square) => move(from)}
          onSquareClick={onSquare}
          customSquareStyles={styles}
          customDarkSquareStyle={{ backgroundColor: 'var(--board-dark)' }}
          customLightSquareStyle={{ backgroundColor: 'var(--board-light)' }}
          animationDuration={0}
        />
      )}
    </div>
  );
}
