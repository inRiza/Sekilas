'use client';

import { useSyncExternalStore } from 'react';

import { isDemoMode } from '@/lib/demo/demo-data';

const AUTH_EVENT = 'sekilas:auth-changed';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(AUTH_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(AUTH_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** `true` saat akun demo aktif. Render server selalu `false` agar hidrasi tetap cocok. */
export function useIsDemo(): boolean {
  return useSyncExternalStore(subscribe, isDemoMode, () => false);
}
