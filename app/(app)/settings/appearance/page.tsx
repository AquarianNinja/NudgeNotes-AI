'use client';

import { useRouter } from 'next/navigation';
import { Monitor, Sun, Moon } from 'lucide-react';
import { InsetGroup } from '@/components/ui';
import { useSettings } from '@/components/app/useSettings';
import { post } from '@/lib/api';
import { cn } from '@/lib/cn';
import { SettingSelect } from '@/components/app/SettingControls';

const THEMES = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

/** Apply the theme immediately on the client; the cookie keeps server renders in sync (no flash on reload). */
function applyThemeToDocument(theme: string) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

export default function AppearancePage() {
  const { settings } = useSettings();
  const router = useRouter();
  async function setTheme(theme: string) {
    applyThemeToDocument(theme);
    await post('/api/theme', { theme });
    router.refresh();
  }
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : ['UTC'];
  return (
    <div className="flex flex-col gap-8">
      <InsetGroup title="Theme">
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3 p-4">
          {THEMES.map((t) => {
            const active = (settings?.theme ?? 'system') === t.value;
            return (
              <button
                key={t.value}
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(t.value)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-2xl border px-3 py-4 text-[13.5px] font-medium transition-colors',
                  active ? 'border-action bg-surface-2' : 'border-divider hover:bg-surface-2',
                )}
              >
                <t.icon className="size-5" aria-hidden />
                {t.label}
              </button>
            );
          })}
        </div>
      </InsetGroup>
      <InsetGroup title="Region" footer="Used for meeting times, reminders, schedules and reports.">
        <SettingSelect k="timezone" label="Time zone" options={zones.map((z) => ({ value: z, label: z }))} />
      </InsetGroup>
    </div>
  );
}
