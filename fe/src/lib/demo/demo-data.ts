import type { UserAccount, WhatIfProjectionData } from '@/types/api';

/**
 * Akun demo: hasil analisis nyata yang dibekukan sebagai berkas statis (public/demo/snapshot.json
 * beserta video, frame, dan aset 3D). Mode ini tidak memanggil backend sama sekali, sehingga
 * tetap tampil utuh saat FE dideploy sendiri (misalnya di Vercel).
 *
 * Snapshot dibuat ulang dengan be/scripts/export_demo.py dari akun sumber.
 */

export const DEMO_USER: UserAccount = {
  id: 'demo',
  name: 'Akun Demo',
  email: 'demo@sekilas.id',
  avatar_url: undefined,
};

const DEMO_SESSION_KEY = 'sekilas_demo_user_v1';
export const DEMO_READ_ONLY_MESSAGE =
  'Akun demo hanya untuk melihat hasil. Masuk dengan akun sendiri untuk memulai analisis baru.';

type WhatIfMode = 'estimasi_cepat' | 'terverifikasi_simulasi';

interface DemoSnapshot {
  api: Record<string, unknown>;
  whatif: Record<string, Partial<Record<WhatIfMode, Record<string, WhatIfProjectionData>>>>;
}

/** Sesi demo aktif bila login cepat demo dipakai (disimpan di localStorage oleh use-auth). */
export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DEMO_SESSION_KEY) !== null;
  } catch {
    return false;
  }
}

let snapshotPromise: Promise<DemoSnapshot | null> | null = null;

function loadSnapshot(): Promise<DemoSnapshot | null> {
  snapshotPromise ??= fetch('/demo/snapshot.json')
    .then((res) => (res.ok ? (res.json() as Promise<DemoSnapshot>) : null))
    .catch(() => null);
  return snapshotPromise;
}

/** Respons GET yang dibekukan untuk `path` (sama dengan path API v1). `null` bila tidak ada. */
export async function demoGet<T>(path: string): Promise<T | null> {
  const snap = await loadSnapshot();
  if (!snap) return null;
  const exact = snap.api[path];
  if (exact !== undefined) return exact as T;
  const bare = path.split('?')[0]!;
  const value = snap.api[bare];
  return value === undefined ? null : (value as T);
}

/** Proyeksi what-if yang sudah dihitung untuk setiap kombinasi rekomendasi yang dicentang. */
export async function demoWhatIf(
  analysisId: string,
  checkedIds: string[],
  mode: WhatIfMode,
): Promise<WhatIfProjectionData | null> {
  const snap = await loadSnapshot();
  const byMode = snap?.whatif[analysisId];
  if (!byMode) return null;
  const key = [...checkedIds].sort().join(',');
  return byMode[mode]?.[key] ?? byMode.estimasi_cepat?.[key] ?? null;
}
