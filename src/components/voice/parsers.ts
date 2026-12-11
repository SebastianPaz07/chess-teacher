import { Chess } from 'chess.js';

/**
 * Convierte lo que se oye en órdenes de ajedrez. Sin React ni micrófono:
 * recibe texto, así que sirve para cualquier pantalla y se prueba solo.
 */
export type Color = 'w' | 'b';
type PieceType = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';

const PIECES: Record<string, PieceType> = {
  rey: 'k', dama: 'q', reina: 'q', torre: 'r', torres: 'r', alfil: 'b', alfiles: 'b', alfin: 'b',
  caballo: 'n', caballos: 'n', peon: 'p', peones: 'p',
};
export const PIECE_NAMES: Record<PieceType, string> = { k: 'rey', q: 'dama', r: 'torre', b: 'alfil', n: 'caballo', p: 'peón' };
const COLORS: Record<string, Color> = { blanco: 'w', blanca: 'w', blancas: 'w', blancos: 'w', negro: 'b', negra: 'b', negras: 'b', negros: 'b' };
// Cómo suelen transcribirse las letras de las columnas
const FILES: Record<string, string> = { a: 'a', ah: 'a', b: 'b', be: 'b', ve: 'b', c: 'c', ce: 'c', se: 'c', d: 'd', de: 'd', e: 'e', f: 'f', efe: 'f', g: 'g', ge: 'g', h: 'h', hache: 'h' };
const RANKS: Record<string, string> = { uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8' };

type Token = { square: string } | { word: string };

function tokenize(text: string): Token[] {
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const out: Token[] = [];
  for (let i = 0; i < words.length; i++) {
    const file = FILES[words[i]];
    const next = words[i + 1] ?? '';
    const rank = RANKS[next] ?? (/^[1-8]$/.test(next) ? next : undefined);
    if (file && rank) {
      out.push({ square: file + rank });
      i++;
    } else out.push({ word: words[i] });
  }
  return out;
}

export type PlacementCommand = { type: 'place'; piece: string; square: string } | { type: 'erase'; square: string } | { type: 'check' };

/**
 * «Caballo a d4», «rey blanco e1, torre negra a8», «peones a2 b2», «borrar d4», «comprobar».
 * El color dicho se mantiene para las órdenes siguientes.
 */
export function parsePlacement(text: string, color: Color): { commands: PlacementCommand[]; color: Color } {
  const commands: PlacementCommand[] = [];
  let piece: PieceType | null = null;
  let erase = false;
  let justPlaced = false;
  for (const t of tokenize(text)) {
    if ('square' in t) {
      if (erase) commands.push({ type: 'erase', square: t.square });
      else if (piece) commands.push({ type: 'place', piece: color + piece.toUpperCase(), square: t.square });
      justPlaced = !erase && !!piece;
      continue;
    }
    if (COLORS[t.word]) {
      color = COLORS[t.word];
      // «Rey a d1 negro»: el color dicho al final corrige la pieza recién puesta
      const last = commands[commands.length - 1];
      if (justPlaced && last?.type === 'place') last.piece = color + last.piece[1];
    } else if (PIECES[t.word]) {
      piece = PIECES[t.word];
      erase = false;
    } else if (/^(borra|borrar|quita|quitar)$/.test(t.word)) erase = true;
    else if (/^(comprobar|comprueba)$/.test(t.word)) commands.push({ type: 'check' });
    justPlaced = false;
  }
  return { commands, color };
}

export type MoveResult = { san: string } | { error: string };

/**
 * Anota una jugada dictada sobre la posición `fen`: «caballo a f3», «e4», «alfil por c6»,
 * «caballo de b a d2», «enroque corto», «peón e8 dama».
 */
export function parseMove(text: string, fen: string): MoveResult {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  const tokens = tokenize(text);
  const words = tokens.map((t) => ('word' in t ? t.word : ''));

  if (words.includes('enroque') || words.includes('enroco')) {
    const san = words.includes('largo') ? 'O-O-O' : 'O-O';
    const move = legal.find((m) => m.san.replace(/[+#]$/, '') === san);
    return move ? { san: move.san } : { error: 'Ese enroque no es legal ahora.' };
  }

  const squares = tokens.flatMap((t, i) => ('square' in t ? [{ square: t.square, i }] : []));
  const target = squares[squares.length - 1];
  if (!target) return { error: 'No escuché la casilla.' };

  const before = words.slice(0, target.i);
  const piece = before.map((w) => PIECES[w]).find(Boolean) ?? 'p';
  const promotion = words.slice(target.i + 1).map((w) => PIECES[w]).find(Boolean);

  // Casilla, columna o fila de salida, para distinguir entre dos piezas iguales
  let from = squares.length > 1 ? squares[0].square : '';
  before.forEach((w, i) => {
    const next = before[i + 1] ?? '';
    const hint = FILES[next] ?? RANKS[next] ?? (/^[1-8]$/.test(next) ? next : '');
    if ((w === 'de' || w === 'desde') && hint) from = hint;
    else if ((next === 'por' || next === 'come') && FILES[w]) from = FILES[w];
  });

  const found = legal.filter((m) => m.to === target.square && m.piece === piece && m.from.includes(from) && (!m.promotion || m.promotion === (promotion ?? 'q')));
  if (found.length === 1) return { san: found[0].san };
  if (!found.length) return { error: `No hay jugada legal de ${PIECE_NAMES[piece]} a ${target.square}.` };
  return { error: `Dos pueden llegar: di de cuál (${found.map((m) => m.from).join(' o ')}).` };
}
