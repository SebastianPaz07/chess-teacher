import { z } from 'zod';
import { TrapSchema } from './schema';
import data from './traps.json';

/** Colección escrita a mano; las jugadas se validan en content.test.ts. */
export const allTraps = z.array(TrapSchema).parse(data);
export const getTrap = (id: string) => allTraps.find((t) => t.id === id);
