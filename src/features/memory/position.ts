import { Chess } from 'chess.js';
import { resolveFen } from '@/services/chess/chessUtils';

/** Casilla → pieza en el formato de react-chessboard («wK», «bP»). */
export type Placement = Record<string, string>;
export type MemoryLevel = 'facil' | 'medio' | 'dificil';

export const LEVELS: { key: MemoryLevel; name: string; detail: string; xp: number }[] = [
  { key: 'facil', name: 'Fácil', detail: 'Hasta 8 piezas', xp: 6 },
  { key: 'medio', name: 'Medio', detail: 'De 9 a 16 piezas', xp: 10 },
  { key: 'dificil', name: 'Difícil', detail: '17 piezas o más', xp: 15 },
];

export function fromFen(fen: string): Placement {
  const out: Placement = {};
  for (const p of new Chess(resolveFen(fen)).board().flat()) if (p) out[p.square] = p.color + p.type.toUpperCase();
  return out;
}

export const levelOf = (pieces: number): MemoryLevel => (pieces <= 8 ? 'facil' : pieces <= 16 ? 'medio' : 'dificil');

export function compare(target: Placement, answer: Placement) {
  const squares = Object.keys(target);
  const correct = squares.filter((s) => answer[s] === target[s]).length;
  const missing = squares.filter((s) => !answer[s]);
  const wrong = squares.filter((s) => answer[s] && answer[s] !== target[s]);
  const extra = Object.keys(answer).filter((s) => !target[s]);
  // Las piezas sobrantes restan: llenar el tablero no sirve
  const accuracy = correct / (squares.length + extra.length || 1);
  return { correct, total: squares.length, missing, wrong, extra, accuracy };
}

/** Perfecta: todos los puntos del nivel; 70 % o más: la mitad. */
export function memoryXp(level: MemoryLevel, accuracy: number): number {
  const full = LEVELS.find((l) => l.key === level)!.xp;
  return accuracy === 1 ? full : accuracy >= 0.7 ? Math.floor(full / 2) : 0;
}

export const formatTime = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
