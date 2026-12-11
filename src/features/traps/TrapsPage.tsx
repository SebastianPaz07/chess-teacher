import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MenuCards } from '@/components/layout/MenuCards';
import { PageHeader } from '@/components/layout/PageHeader';
import { Tabs } from '@/components/ui';
import { allTraps } from '@/content/traps';
import { useProgressStore } from '@/store/progressStore';
import { ENDLESS_OPENINGS } from './openings';

const CATEGORIES = [
  { value: 'todas', label: 'Todas' },
  { value: 'trampa', label: 'Trampas' },
  { value: 'gambito', label: 'Gambitos' },
  { value: 'mate', label: 'Mates' },
  { value: 'defensa', label: 'Defensas' },
];

export function TrapsPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('ver') === 'sinfin' ? 'sinfin' : 'coleccion';
  const [category, setCategory] = useState('todas');
  const done = useProgressStore((s) => s.traps);
  const mastered = allTraps.filter((t) => done[t.id]?.mastered).length;
  const list = allTraps.filter((t) => category === 'todas' || t.category === category);

  return (
    <div className="stack">
      <PageHeader compact icon="target" title="Memoria de jugadas" subtitle="Míralas, entiende la idea y repítelas sin ayuda." />
      <Tabs
        value={view}
        onChange={(v) => setParams(v === 'sinfin' ? { ver: v } : {}, { replace: true })}
        items={[
          { value: 'coleccion', label: `Colección ${mastered}/${allTraps.length}`, icon: 'books' },
          { value: 'sinfin', label: 'Sin fin', icon: 'lightning' },
        ]}
      />
      {view === 'coleccion' ? (
        <>
          <Tabs size="sm" value={category} onChange={setCategory} items={CATEGORIES} />
          <MenuCards
            label="Colección"
            items={list.map((t) => ({
              to: `/practica/jugadas/${t.id}`,
              icon: done[t.id]?.mastered ? 'check' : 'target',
              title: t.name,
              detail: t.summary,
              meta: `${t.opening} · ${t.side === 'w' ? 'blancas' : 'negras'}${done[t.id]?.mastered ? ' · Dominada' : ''}`,
            }))}
          />
        </>
      ) : (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Posiciones ganadoras de partidas reales, a tu nivel. Siempre hay más. Elige de qué apertura:
          </p>
          <MenuCards
            label="Aperturas"
            items={[{ key: '', name: 'Todas las aperturas' }, ...ENDLESS_OPENINGS].map((o) => ({
              to: `/practica/jugadas/sin-fin${o.key ? `?apertura=${o.key}` : ''}`,
              icon: 'puzzle',
              title: o.name,
              detail: 'Puzzles nuevos cada vez',
            }))}
          />
        </>
      )}
    </div>
  );
}
