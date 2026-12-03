'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { setDemoUserSession } from '@/lib/auth/use-auth';
import { DEMO_USER, demoGet } from '@/lib/demo/demo-data';
import type { Business } from '@/types/api';

/** Pintu masuk akun demo dari landing: aktifkan sesi demo lalu buka dasbor analisis utamanya. */
export default function DemoEntryPage() {
  const router = useRouter();
  useEffect(() => {
    setDemoUserSession(DEMO_USER);
    void demoGet<Business[]>('/businesses').then((list) => {
      const biz = list?.[0];
      router.replace(
        biz?.primary_analysis_id
          ? `/business/analysis?analysisId=${encodeURIComponent(biz.primary_analysis_id)}&businessId=${encodeURIComponent(biz.id)}`
          : '/businesses/analyses',
      );
    });
  }, [router]);

  return (
    <div className="grid min-h-screen place-items-center bg-white text-sm text-muted">Membuka akun demo…</div>
  );
}
