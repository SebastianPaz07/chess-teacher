import { describe, expect, it } from 'vitest';
import { START_FEN } from '@/services/chess/chessUtils';
import { parseMove, parsePlacement } from './parsers';

const placed = (text: string) => parsePlacement(text, 'w').commands.map((c) => (c.type === 'place' ? `${c.piece}@${c.square}` : c.type === 'erase' ? `-${c.square}` : c.type));

describe('voz: poner fichas', () => {
  it('entiende piezas, casillas y transcripciones habituales', () => {
    expect(placed('Caballo a d4')).toEqual(['wN@d4']);
    expect(placed('Rey a D1.')).toEqual(['wK@d1']);
    expect(placed('peón e cuatro')).toEqual(['wP@e4']);
    expect(placed('caballo a de 4')).toEqual(['wN@d4']);
    expect(placed('alfil be tres')).toEqual(['wB@b3']);
    expect(placed('reina hache 5')).toEqual(['wQ@h5']);
  });

  it('varias órdenes, colores, borrar y comprobar', () => {
    expect(placed('rey blanco e1, torre negra a8')).toEqual(['wK@e1', 'bR@a8']);
    expect(placed('rey a d1 negro')).toEqual(['bK@d1']);
    expect(placed('peones a2 b2')).toEqual(['wP@a2', 'wP@b2']);
    expect(placed('borrar d4 y comprobar')).toEqual(['-d4', 'check']);
    expect(parsePlacement('dama negra h5', 'w').color).toBe('b');
  });

  it('ignora lo que no es una orden', () => {
    expect(placed('hola, qué tal')).toEqual([]);
    expect(placed('d4')).toEqual([]);
  });
});

describe('voz: anotar jugadas', () => {
  it('devuelve la jugada legal', () => {
    expect(parseMove('peón e4', START_FEN)).toEqual({ san: 'e4' });
    expect(parseMove('e cuatro', START_FEN)).toEqual({ san: 'e4' });
    expect(parseMove('caballo a efe 3', START_FEN)).toEqual({ san: 'Nf3' });
    expect(parseMove('enroque corto', '4k3/8/8/8/8/8/8/4K2R w K - 0 1')).toEqual({ san: 'O-O' });
    expect(parseMove('peón e8 caballo', '8/4P3/8/8/8/8/k7/4K3 w - - 0 1')).toEqual({ san: 'e8=N' });
    expect(parseMove('peón e por d5', 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2')).toEqual({ san: 'exd5' });
  });

  it('pide aclarar o avisa si no es legal', () => {
    const two = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';
    expect(parseMove('caballo d2', two)).toHaveProperty('error');
    expect(parseMove('caballo de b a d2', two)).toEqual({ san: 'Nbd2' });
    expect(parseMove('caballo e5', START_FEN)).toHaveProperty('error');
    expect(parseMove('hola', START_FEN)).toHaveProperty('error');
  });
});
