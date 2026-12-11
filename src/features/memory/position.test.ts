import { describe, expect, it } from 'vitest';
import { compare, formatTime, fromFen, levelOf, memoryXp, simplePosition } from './position';

const target = fromFen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1');

describe('memoria de posiciones', () => {
  it('lee la posición y su nivel', () => {
    expect(target).toEqual({ e8: 'bK', e2: 'wP', e1: 'wK' });
    expect([levelOf(8), levelOf(9), levelOf(17)]).toEqual(['facil', 'medio', 'dificil']);
  });

  it('marca faltantes, mal puestas y sobrantes', () => {
    const r = compare(target, { e8: 'bK', e2: 'wN', a1: 'wQ' });
    expect(r).toMatchObject({ correct: 1, total: 3, missing: ['e1'], wrong: ['e2'], extra: ['a1'], accuracy: 0.25 });
    expect(compare(target, target).accuracy).toBe(1);
  });

  it('nivel inicial: 3 o 4 piezas, con los dos reyes', () => {
    for (let i = 0; i < 200; i++) {
      const pieces = Object.values(simplePosition());
      expect([3, 4]).toContain(pieces.length);
      expect(pieces).toEqual(expect.arrayContaining(['wK', 'bK']));
    }
  });

  it('puntos y tiempo', () => {
    expect([memoryXp('dificil', 1), memoryXp('dificil', 0.7), memoryXp('dificil', 0.69)]).toEqual([15, 7, 0]);
    expect(formatTime(65_400)).toBe('1:05');
  });
});
