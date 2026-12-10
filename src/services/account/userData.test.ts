import { beforeEach, describe, expect, it } from 'vitest';
import { storage } from '@/services/storage/localStorageAdapter';
import { forgetLocal, localData, push, reconcile, type Remote, type UserData } from './userData';

const KEY = 'chess-teacher:game';

function fakeRemote() {
  const rows = new Map<string, { data: UserData; version: number }>();
  const remote: Remote = {
    read: async (id) => rows.get(id) ?? null,
    write: async (id, data, expected) => {
      if ((rows.get(id)?.version ?? null) !== expected) return null;
      const version = (expected ?? 0) + 1;
      rows.set(id, { data, version });
      return version;
    },
  };
  return { rows, remote };
}

describe('datos de la cuenta', () => {
  beforeEach(() => forgetLocal());

  it('quien juega sin cuenta y la crea conserva su progreso', async () => {
    const { rows, remote } = fakeRemote();
    storage.setItem(KEY, 'invitado');
    expect(await reconcile(remote, 'ana')).toBe('ready');
    expect(rows.get('ana')?.data[KEY]).toBe('invitado');
  });

  it('al cerrar sesión queda vacío y al volver se recupera', async () => {
    const { remote } = fakeRemote();
    storage.setItem(KEY, 'de ana');
    await reconcile(remote, 'ana');
    forgetLocal();
    expect(localData()).toEqual({});
    expect(await reconcile(remote, 'ana')).toBe('reload');
    expect(localData()[KEY]).toBe('de ana');
  });

  it('una cuenta nueva no hereda lo de otra', async () => {
    const { rows, remote } = fakeRemote();
    storage.setItem(KEY, 'de ana');
    await reconcile(remote, 'ana');
    expect(await reconcile(remote, 'beto')).toBe('reload');
    expect(localData()).toEqual({});
    expect(rows.has('beto')).toBe(false);
  });

  it('un dispositivo atrasado no pisa lo que guardó otro', async () => {
    const { rows, remote } = fakeRemote();
    storage.setItem(KEY, 'viejo');
    await reconcile(remote, 'ana');
    rows.set('ana', { data: { [KEY]: 'nuevo' }, version: 2 });
    expect(await push(remote, 'ana')).toBe(false);
    expect(await reconcile(remote, 'ana')).toBe('reload');
    expect(localData()[KEY]).toBe('nuevo');
  });

  it('lo propio del dispositivo no se sube', () => {
    storage.setItem('chess-teacher:next-after-confirm', '/unirse/ABC');
    expect(localData()).toEqual({});
  });
});
