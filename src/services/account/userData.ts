/**
 * Qué parte del navegador pertenece a la cuenta y cómo se cruza con la nube.
 * Sin React ni Supabase, para poder probarlo.
 */
import { STORAGE_PREFIX } from '@/services/storage/StorageAdapter';
import { storage } from '@/services/storage/localStorageAdapter';

export type UserData = Record<string, string>;

export interface Remote {
  read(userId: string): Promise<{ data: UserData; version: number } | null>;
  /** `expected` = versión que se va a reemplazar (null: crear). Devuelve la nueva, o null si otro guardó antes */
  write(userId: string, data: UserData, expected: number | null): Promise<number | null>;
}

const PREFIXES = [STORAGE_PREFIX, 'profe-ajedrez:'];
/** Cosas de este dispositivo, no de la cuenta */
const DEVICE_ONLY = [`${STORAGE_PREFIX}next-after-confirm`, `${STORAGE_PREFIX}club-mock`];
/** De quién es lo que hay en el navegador (sin dueño: alguien sin cuenta) y qué versión se vio */
const OWNER_KEY = 'chess-account:owner';
const VERSION_KEY = 'chess-account:version';

const accountKeys = () => storage.keys().filter((k) => PREFIXES.some((p) => k.startsWith(p)) && !DEVICE_ONLY.includes(k));

export const localData = (): UserData => Object.fromEntries(accountKeys().map((k) => [k, storage.getItem(k) ?? '']));

export const sameData = (a: UserData, b: UserData) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

function replaceLocal(data: UserData) {
  for (const k of accountKeys()) if (!(k in data)) storage.removeItem(k);
  for (const [k, v] of Object.entries(data)) storage.setItem(k, v);
}

function remember(userId: string, version: number | null) {
  storage.setItem(OWNER_KEY, userId);
  if (version === null) storage.removeItem(VERSION_KEY);
  else storage.setItem(VERSION_KEY, String(version));
}

const seenVersion = () => Number(storage.getItem(VERSION_KEY)) || null;

export const ownerId = () => storage.getItem(OWNER_KEY);

/** Deja el navegador como el de alguien nuevo */
export function forgetLocal() {
  replaceLocal({});
  storage.removeItem(OWNER_KEY);
  storage.removeItem(VERSION_KEY);
}

/** Sube lo local. false = otro dispositivo guardó antes: hay que volver a cruzar */
export async function push(remote: Remote, userId: string): Promise<boolean> {
  const version = await remote.write(userId, localData(), seenVersion());
  if (version === null) return false;
  remember(userId, version);
  return true;
}

/**
 * Cruza el navegador con la cuenta al iniciar sesión o abrir la app.
 * 'reload' = lo local cambió por debajo de la app y hay que recargarla.
 */
export async function reconcile(remote: Remote, userId: string): Promise<'ready' | 'reload'> {
  const row = await remote.read(userId);
  const owner = ownerId();
  const local = localData();

  // La nube manda si el navegador es de otro (o de nadie) o si otro dispositivo guardó después
  if (row && (owner !== userId || row.version !== seenVersion())) {
    replaceLocal(row.data);
    remember(userId, row.version);
    return sameData(local, row.data) ? 'ready' : 'reload';
  }
  // Lo que dejó otra cuenta no se le pasa a esta
  if (!row && owner && owner !== userId) {
    replaceLocal({});
    remember(userId, null);
    return Object.keys(local).length ? 'reload' : 'ready';
  }
  // Es de esta cuenta, o de alguien sin cuenta que la acaba de crear: se sube
  if (row && sameData(local, row.data)) return 'ready';
  if (!row) storage.removeItem(VERSION_KEY);
  return (await push(remote, userId)) ? 'ready' : reconcile(remote, userId);
}
