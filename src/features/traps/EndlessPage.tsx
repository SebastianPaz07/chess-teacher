import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button, EmptyState, Loader } from '@/components/ui';
import { loadPuzzlesFor } from '@/content/puzzles';
import type { Exercise } from '@/content/schema';
import { FALLBACK_INFO, THEME_INFO } from '@/features/exercises/themeInfo';
import { resolveFen } from '@/services/chess/chessUtils';
import { fetchLichessPuzzles } from '@/services/lichess/lichessPuzzles';
import { motifOf } from '@/services/lichess/themes';
import { useGameStore } from '@/store/gameStore';
import { useProgressStore } from '@/store/progressStore';
import { ENDLESS_OPENINGS } from './openings';
import { PlayTrap } from './PlayTrap';

/** Pide un puzzle nuevo a Lichess; sin red, usa los incluidos en la app (de cualquier apertura). */
async function nextPuzzle(angle: string | undefined, rating: number, exclude: Set<string>) {
  // De una sola jugada no hay nada que memorizar: se piden varios y se prefiere una secuencia
  const found = await fetchLichessPuzzles({ count: 3, rating, angle, exclude });
  const online = found.find((e) => e.solution.length >= 3) ?? found[0];
  if (online) return { puzzle: online, offline: false };
  const local = (await loadPuzzlesFor(rating, null, exclude)).filter((e) => !exclude.has(e.id) && e.solution.length >= 3);
  const puzzle = local[Math.floor(Math.random() * local.length)];
  return puzzle ? { puzzle, offline: true } : null;
}

export function EndlessPage() {
  const [params] = useSearchParams();
  const opening = ENDLESS_OPENINGS.find((o) => o.key === params.get('apertura'));
  const [current, setCurrent] = useState<{ puzzle: Exercise; offline: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const seen = useRef(new Set<string>());
  const request = useRef(0);

  const load = useCallback(async () => {
    const mine = ++request.current;
    setLoading(true);
    const exclude = new Set([...Object.keys(useProgressStore.getState().traps), ...seen.current]);
    const found = await nextPuzzle(opening?.key, useGameStore.getState().rating, exclude).catch(() => null);
    if (mine !== request.current) return;
    if (found) seen.current.add(found.puzzle.id);
    setCurrent(found);
    setLoading(false);
  }, [opening?.key]);

  useEffect(() => {
    void load();
  }, [load]);

  const puzzle = current?.puzzle;
  return (
    <div className="stack">
      <PageHeader compact icon="lightning" title="Sin fin" subtitle={opening?.name ?? 'Todas las aperturas'} actions={<Button size="sm" variant="ghost" onClick={() => void load()} disabled={loading}>Otro puzzle</Button>} />
      {loading ? (
        <Loader />
      ) : !puzzle ? (
        <EmptyState title="No pudimos traer un puzzle" description="Revisa tu conexión e inténtalo de nuevo." action={<Button onClick={() => void load()}>Reintentar</Button>} />
      ) : (
        <>
          {current.offline && <p className="muted">Sin conexión con Lichess: este puzzle viene incluido en la app y puede ser de cualquier apertura.</p>}
          <PlayTrap
            key={puzzle.id}
            id={puzzle.id}
            fen={resolveFen(puzzle.fen)}
            moves={puzzle.solution}
            side={resolveFen(puzzle.fen).split(' ')[1] === 'b' ? 'b' : 'w'}
            idea={`${puzzle.title}: ${(THEME_INFO[motifOf(puzzle)] ?? FALLBACK_INFO).description}`}
            onNext={() => void load()}
          />
        </>
      )}
    </div>
  );
}
