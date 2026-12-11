import { Chess } from 'chess.js';
import { resolveFen } from '@/services/chess/chessUtils';

/** Casilla → pieza en el formato de react-chessboard («wK», «bP»). */
export type Placement = Record<string, string>;
export type MemoryLevel = 'inicial' | 'facil' | 'medio' | 'dificil';

export const LEVELS: { key: MemoryLevel; name: string; detail: string; xp: number }[] = [
  { key: 'inicial', name: 'Inicial', detail: '3 o 4 piezas, para empezar', xp: 3 },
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

/** Posición sencilla al azar: los dos reyes y una o dos piezas más. */
export function simplePosition(random: () => number = Math.random): Placement {
  const pick = <T>(list: ArrayLike<T>) => list[Math.floor(random() * list.length)];
  const out: Placement = {};
  const free = (piece: string): string => {
    // Los peones no pueden estar en la primera ni en la última fila
    const square = pick('abcdefgh') + pick(piece[1] === 'P' ? '234567' : '12345678');
    return out[square] ? free(piece) : square;
  };
  const adjacent = (a: string, b: string) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) <= 1 && Math.abs(Number(a[1]) - Number(b[1])) <= 1;
  const white = free('wK');
  out[white] = 'wK';
  let black = free('bK');
  while (adjacent(white, black)) black = free('bK');
  out[black] = 'bK';
  for (let n = random() < 0.5 ? 1 : 2; n > 0; n--) {
    const piece = pick('wb') + pick('QRBNP');
    out[free(piece)] = piece;
  }
  return out;
}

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
