/** Niveles, rangos y recompensas de XP. */

export interface Rank {
  id: string;
  name: string;
  icon: string;
  minLevel: number;
}

export const RANKS: Rank[] = [
  { id: 'novato', name: 'Novato', icon: 'piece-pawn', minLevel: 1 },
  { id: 'aprendiz', name: 'Aprendiz', icon: 'piece-knight', minLevel: 3 },
  { id: 'aficionado', name: 'Aficionado', icon: 'piece-bishop', minLevel: 5 },
  { id: 'competidor', name: 'Competidor', icon: 'piece-rook', minLevel: 8 },
  { id: 'veterano', name: 'Veterano', icon: 'piece-queen', minLevel: 11 },
  { id: 'experto', name: 'Experto', icon: 'piece-king', minLevel: 15 },
  { id: 'maestro', name: 'Maestro', icon: 'crown', minLevel: 20 },
];

/** XP total necesaria para alcanzar el nivel L: 100·L·(L−1) → 0, 200, 600, 1200, 2000… */
export const xpForLevel = (level: number) => 100 * level * (level - 1);

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - base, needed: next - base, ratio: (xp - base) / (next - base) };
}

export function rankForLevel(level: number): Rank {
  return [...RANKS].reverse().find((r) => level >= r.minLevel) ?? RANKS[0];
}

export const XP = {
  lessonBase: 50,
  perfectLessonBonus: 25,
  puzzleSolved: 15,
  puzzleFirstTry: 10,
  reviewCard: 8,
  openingLine: 20,
  guessMove: 5,
  trapClean: 15,
  trapHelped: 6,
  rushPerPoint: 4,
  questReward: 40,
  dailyPlanComplete: 60,
  placement: 100,
  challengePlayed: 30,
  challengeWon: 50,
  weeklyPerPuzzle: 10,
} as const;

/** Multiplicador por combo de aciertos seguidos. */
export function comboMultiplier(combo: number): number {
  if (combo >= 8) return 3;
  if (combo >= 4) return 2;
  return 1;
}

export interface TrapRecord {
  times: number;
  /** Repetida sin errores ni ayuda */
  mastered: boolean;
}

/** Puntos por repetir una jugada ganadora: la primera vez, y la diferencia al dominarla. Repetir de más no suma. */
export function trapXp(prev: TrapRecord | undefined, clean: boolean): number {
  if (!prev) return clean ? XP.trapClean : XP.trapHelped;
  return clean && !prev.mastered ? XP.trapClean - XP.trapHelped : 0;
}
