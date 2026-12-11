/**
 * Con sesión iniciada, el progreso vive en la cuenta (tabla `user_data`) y el
 * navegador es solo la copia de trabajo. Al cerrar sesión se guarda y se limpia.
 */
import { clearSnapshots } from '@/services/club/snapshot';
import { freezeStorage } from '@/services/storage/localStorageAdapter';
import { supabase } from '@/services/supabase/client';
import { useAccountSyncStore } from '@/store/accountSyncStore';
import { useAuthStore } from '@/store/authStore';
import { useClubClaimsStore } from '@/store/clubStore';
import { useGameStore } from '@/store/gameStore';
import { useProgressStore } from '@/store/progressStore';
import { useReviewStore } from '@/store/reviewStore';
import { useSettingsStore } from '@/store/settingsStore';
import { forgetLocal, localData, ownerId, push, reconcile, sameData, type Remote, type UserData } from './userData';

/** Espera tras el último cambio antes de guardar */
const SETTLE_MS = 3_000;

let userId: string | null = null;
let ready = false;
/** false si la base de datos aún no tiene `user_data`: todo sigue solo en el navegador */
let installed = true;
let saved: UserData = {};
let queue: Promise<unknown> = Promise.resolve();

const notInstalled = (code?: string) => code === 'PGRST205' || code === '42P01';

function fail(error: { code?: string; message: string }): never {
  if (notInstalled(error.code)) installed = false;
  throw new Error(error.message);
}

const remote: Remote = {
  async read(id) {
    const { data, error } = await supabase!.from('user_data').select('data, version').eq('user_id', id).maybeSingle();
    if (error) fail(error);
    return data as { data: UserData; version: number } | null;
  },
  async write(id, data, expected) {
    const row = { user_id: id, data, version: (expected ?? 0) + 1, updated_at: new Date().toISOString() };
    const table = supabase!.from('user_data');
    const res = expected === null ? await table.insert(row).select('version') : await table.update(row).eq('user_id', id).eq('version', expected).select('version');
    // 23505: otro dispositivo creó la fila primero
    if (res.error?.code === '23505') return null;
    if (res.error) fail(res.error);
    return res.data?.length ? row.version : null;
  },
};

/** El progreso solo se publica al club cuando ya es el de esta cuenta (si no, se pisaría con ceros) */
export const canPublish = () => !supabase || !installed || (ready && ownerId() === userId);

/** Una operación a la vez */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => undefined);
  return next;
}

/** Guarda lo pendiente (o hace el primer cruce). 'reload' = la app debe recargarse */
async function save(): Promise<'ready' | 'reload'> {
  const id = userId;
  if (!id || !installed) return 'ready';
  if (ready) {
    if (sameData(saved, localData())) return 'ready';
    if (await push(remote, id)) {
      saved = localData();
      return 'ready';
    }
  }
  const result = await reconcile(remote, id);
  saved = localData();
  return result;
}

function sync() {
  return serial(async () => {
    const wasReady = ready;
    const result = await save();
    if (!userId) return;
    if (result === 'reload') {
      ready = false;
      freezeStorage();
      window.location.reload();
      return;
    }
    ready = true;
    useAccountSyncStore.setState({ ready: true });
    if (!wasReady) await import('@/services/club/sync').then((m) => m.publishNow());
  }).catch((e) => {
    // Sin conexión o sin tabla: la app sigue con lo que hay en el navegador
    useAccountSyncStore.setState({ ready: true });
    console.warn('No se pudo sincronizar la cuenta', e);
  });
}

let started = false;

export function startAccountSync() {
  if (started || !supabase) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    const id = session?.user.id ?? null;
    if (!id) useAccountSyncStore.setState({ ready: true });
    if (id === userId) return;
    userId = id;
    ready = false;
    if (id) useAccountSyncStore.setState({ ready: false });
    // Fuera del aviso de Supabase: dentro no se pueden hacer consultas
    if (id) setTimeout(() => void sync(), 0);
  });

  let timer: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    if (!userId) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void sync(), SETTLE_MS);
  };
  for (const store of [useSettingsStore, useGameStore, useProgressStore, useReviewStore, useClubClaimsStore]) store.subscribe(schedule);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && userId && void sync());
  window.addEventListener('online', () => userId && void sync());
}

/** Cierra sesión: guarda en la cuenta y deja la app como para alguien nuevo */
export async function signOutAndClear() {
  if (supabase && userId) {
    try {
      await serial(save);
    } catch {
      // Sin guardar no se borra nada
      if (installed) throw new Error('No pudimos guardar tu progreso. Revisa tu conexión e inténtalo de nuevo.');
    }
  }
  const clear = Boolean(supabase && userId && installed);
  ready = false;
  await useAuthStore.getState().signOut();
  if (!clear) return;
  userId = null;
  forgetLocal();
  clearSnapshots();
  freezeStorage();
  window.location.assign('/empezar');
}
