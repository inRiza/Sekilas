'use client';

import { Eye } from 'lucide-react';
import Link from 'next/link';

import { setDemoUserSession } from '@/lib/auth/use-auth';
import { useIsDemo } from '@/lib/demo/use-demo';

/** Pita penanda akun demo: data tampil dari hasil analisis yang dibekukan, hanya untuk dilihat. */
export function DemoBanner() {
  const isDemo = useIsDemo();
  if (!isDemo) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-primary-10 px-4 py-2 text-[13px] text-primary-40 sm:px-6">
      <Eye size={15} className="shrink-0" />
      <span className="flex-1">Mode demo: hasil analisis nyata yang hanya bisa dilihat, tidak bisa diubah.</span>
      <Link href="/masuk" onClick={() => setDemoUserSession(null)} className="font-medium underline-offset-2 hover:underline">
        Masuk dengan akun sendiri
      </Link>
    </div>
  );
}
