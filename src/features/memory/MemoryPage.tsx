import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PieceScene } from '@/components/illustrations/PieceScene';
import { MenuCards } from '@/components/layout/MenuCards';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge, Button, Card, Loader } from '@/components/ui';
import { loadPuzzles } from '@/content/puzzles';
import { resolveFen } from '@/services/chess/chessUtils';
import { useGameStore } from '@/store/gameStore';
import { useProgressStore } from '@/store/progressStore';
import { compare, formatTime, fromFen, LEVELS, levelOf, memoryXp, type MemoryLevel, type Placement } from './position';
import { SetupBoard } from './SetupBoard';

export function MemoryPage() {
  const [params] = useSearchParams();
  const level = LEVELS.find((l) => l.key === params.get('nivel'));
  const best = useProgressStore((s) => s.memory.best);

  if (level) return <Rounds key={level.key} level={level.key} name={level.name} />;
  return (
    <div className="stack">
      <PageHeader compact icon="eye" title="Memoria de posiciones" subtitle="Mira una posición, memorízala y ármala tú. Se mide cuánto tardas." />
      <MenuCards
        label="Niveles"
        items={LEVELS.map((l) => ({
          to: `/practica/posiciones?nivel=${l.key}`,
          icon: 'eye',
          title: l.name,
          detail: `${l.detail} · hasta ${l.xp} puntos`,
          meta: best[l.key] ? `Mejor perfecta: ${formatTime(best[l.key]!.memorize + best[l.key]!.build)}` : undefined,
        }))}
      />
    </div>
  );
}

interface Position {
  id: string;
  placement: Placement;
  orientation: 'white' | 'black';
}

function Rounds({ level, name }: { level: MemoryLevel; name: string }) {
  const [pool, setPool] = useState<Position[] | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [round, setRound] = useState(0);
  const [failed, setFailed] = useState(false);

  /** Prefiere posiciones que aún no han dado puntos */
  const pick = useCallback((list: Position[], not?: string) => {
    const done = useProgressStore.getState().memory.rewarded;
    const others = list.filter((p) => p.id !== not);
    const fresh = others.filter((p) => !done[p.id]);
    const from = fresh.length ? fresh : others;
    setPosition(from[Math.floor(Math.random() * from.length)] ?? null);
    setRound((r) => r + 1);
  }, []);

  const load = useCallback(() => {
    setFailed(false);
    loadPuzzles()
      .then((all) => {
        const list = all
          .map((e): Position => ({ id: e.id, placement: fromFen(e.fen), orientation: resolveFen(e.fen).split(' ')[1] === 'b' ? 'black' : 'white' }))
          .filter((p) => levelOf(Object.keys(p.placement).length) === level);
        setPool(list);
        pick(list);
      })
      .catch(() => setFailed(true));
  }, [level, pick]);

  useEffect(load, [load]);

  return (
    <div className="stack">
      <PageHeader compact icon="eye" title="Memoria de posiciones" subtitle={`Nivel ${name.toLowerCase()}`} actions={<Button size="sm" variant="ghost" to="/practica/posiciones">Cambiar nivel</Button>} />
      {failed ? (
        <Card title="No pudimos cargar las posiciones">
          <Button onClick={load}>Reintentar</Button>
        </Card>
      ) : !pool || !position ? (
        <Loader />
      ) : (
        <Round key={round} level={level} position={position} onRetry={() => setRound((r) => r + 1)} onNext={() => pick(pool, position.id)} />
      )}
    </div>
  );
}

function Timer({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [since]);
  return (
    <Badge tone="primary" icon="clock">
      {formatTime(Math.max(0, now - since))}
    </Badge>
  );
}

const PIECES = ['K', 'Q', 'R', 'B', 'N', 'P'];
const NAMES: Record<string, string> = { K: 'rey', Q: 'dama', R: 'torre', B: 'alfil', N: 'caballo', P: 'peón' };
const ERASE = 'borrar';

type Phase =
  | { step: 'ver' }
  | { step: 'armar'; memorize: number }
  | { step: 'resultado'; memorize: number; build: number; xp: number };

function Round({ level, position, onRetry, onNext }: { level: MemoryLevel; position: Position; onRetry: () => void; onNext: () => void }) {
  const [phase, setPhase] = useState<Phase>({ step: 'ver' });
  const [since, setSince] = useState(() => Date.now());
  const [answer, setAnswer] = useState<Placement>({});
  const [tool, setTool] = useState('wK');
  const dispatch = useGameStore((s) => s.dispatch);
  const { placement, orientation, id } = position;
  const total = Object.keys(placement).length;

  const startBuilding = () => {
    setPhase({ step: 'armar', memorize: Date.now() - since });
    setSince(Date.now());
  };

  const place = (square: string) => {
    setAnswer((a) => {
      const next = { ...a };
      if (tool === ERASE || next[square] === tool) delete next[square];
      else next[square] = tool;
      return next;
    });
  };

  const check = () => {
    if (phase.step !== 'armar') return;
    const build = Date.now() - since;
    const r = compare(placement, answer);
    const { memory, recordMemory } = useProgressStore.getState();
    const xp = memory.rewarded[id] ? 0 : memoryXp(level, r.accuracy);
    recordMemory({ id, level, rewarded: xp > 0, perfect: r.accuracy === 1, memorize: phase.memorize, build });
    dispatch({ type: 'POSITION_REBUILT', xp });
    setPhase({ step: 'resultado', memorize: phase.memorize, build, xp });
  };

  const side = `Vista desde las ${orientation === 'white' ? 'blancas' : 'negras'}.`;

  if (phase.step === 'ver')
    return (
      <div className="stack" style={{ width: '100%', maxWidth: 520 }}>
        <div className="row">
          <Timer since={since} />
          <Badge>{total} piezas</Badge>
        </div>
        <p className="muted" style={{ margin: 0 }}>Memoriza dónde está cada pieza. {side}</p>
        <SetupBoard id="memorizar" position={placement} orientation={orientation} />
        <Button onClick={startBuilding}>Ya la memoricé</Button>
      </div>
    );

  if (phase.step === 'armar')
    return (
      <div className="stack" style={{ width: '100%', maxWidth: 520 }}>
        <div className="row">
          <Timer since={since} />
          <Badge>
            {Object.keys(answer).length} de {total} piezas
          </Badge>
        </div>
        <p className="muted" style={{ margin: 0 }}>Elige una pieza y toca la casilla. {side}</p>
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
        <div className="row">
          <Button variant={tool === ERASE ? 'accent' : 'secondary'} aria-pressed={tool === ERASE} onClick={() => setTool(ERASE)}>
            Borrador
          </Button>
          <Button variant="ghost" onClick={() => setAnswer({})}>
            Vaciar
          </Button>
          <Button onClick={check}>Comprobar</Button>
        </div>
      </div>
    );

  const r = compare(placement, answer);
  const highlights: Record<string, string> = {};
  for (const sq of [...r.wrong, ...r.extra]) highlights[sq] = 'rgba(214, 69, 69, 0.65)';
  for (const sq of r.missing) highlights[sq] = 'rgba(224, 165, 38, 0.75)';
  const perfect = r.accuracy === 1;

  return (
    <div className="stack" style={{ width: '100%', maxWidth: 520 }}>
      <Card tone={perfect ? 'success' : 'accent'} icon={perfect ? 'trophy' : 'check'} title={perfect ? '¡Posición perfecta!' : `${r.correct} de ${r.total} piezas bien`}>
        <p className="muted">
          Memorizar: <strong>{formatTime(phase.memorize)}</strong> · Armar: <strong>{formatTime(phase.build)}</strong>
          {phase.xp > 0 && ` · +${phase.xp} puntos`}
        </p>
        <div className="row">
          <Button variant="secondary" onClick={onRetry}>
            Reintentar
          </Button>
          <Button onClick={onNext} icon="next">
            Siguiente posición
          </Button>
        </div>
      </Card>
      {!perfect && (
        <>
          <p className="muted" style={{ margin: 0 }}>Tu tablero: en rojo lo que sobra o está mal; en amarillo lo que falta.</p>
          <SetupBoard id="tuya" position={answer} orientation={orientation} highlights={highlights} />
          <p className="muted" style={{ margin: 0 }}>La posición correcta:</p>
          <SetupBoard id="correcta" position={placement} orientation={orientation} />
        </>
      )}
    </div>
  );
}
