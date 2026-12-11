import { create } from 'zustand';
import { isSupabaseConfigured } from '@/services/supabase/client';
import { useAuthStore } from './authStore';

/** true cuando ya se sabe qué hay en la cuenta: sin cuenta, o con el progreso ya cruzado con la nube */
export const useAccountSyncStore = create<{ ready: boolean }>()(() => ({ ready: !isSupabaseConfigured }));

/**
 * true mientras no se sabe si quien abre la app tiene cuenta (y progreso guardado en ella).
 * Así una app recién instalada no manda a armar el plan a quien ya lo tenía.
 */
export function useAccountPending(): boolean {
  const auth = useAuthStore((s) => s.enabled && s.status);
  const synced = useAccountSyncStore((s) => s.ready);
  return auth === 'loading' || (auth === 'signed-in' && !synced);
}
