'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { SETTINGS_SECTIONS } from '@/lib/nav';

export function SettingsNav() {
  const pathname = usePathname();
  const groups = [...new Set(SETTINGS_SECTIONS.map((s) => s.group))];
  return (
    <nav aria-label="Settings sections" className="flex gap-6 overflow-x-auto pb-2 lg:flex-col lg:gap-5 lg:overflow-visible scrollbar-thin">
      {groups.map((g) => (
        <div key={g} className="flex shrink-0 gap-1 lg:flex-col">
          <div className="label-caps hidden px-3 pb-1 lg:block">{g}</div>
          {SETTINGS_SECTIONS.filter((s) => s.group === g).map((s) => {
            const active = pathname === s.href || pathname.startsWith(s.href + '/');
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-9 shrink-0 items-center rounded-full px-3 text-[13.5px] font-medium whitespace-nowrap',
                  active ? 'bg-surface text-fg shadow-[0_1px_0_var(--divider)]' : 'text-fg-2 hover:bg-surface/70 hover:text-fg',
                )}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
