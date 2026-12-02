'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { PageHeader } from '@/components/ui';
import { ReportBuilder } from '@/components/reports/ReportBuilder';

export function NewReport() {
  const router = useRouter();
  const qc = useQueryClient();
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/reports" className="mb-3 inline-flex w-fit items-center gap-1.5 text-[13px] text-fg-2 hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> Reports
      </Link>
      <PageHeader title="New report" subtitle="Combine the AI notes of several meetings into one cited report — now or on a schedule." />
      <ReportBuilder
        onCancel={() => router.push('/reports')}
        onSaved={(r) => {
          void qc.invalidateQueries({ queryKey: ['reports'] });
          router.push(`/reports/${r.id}`);
        }}
      />
    </div>
  );
}
