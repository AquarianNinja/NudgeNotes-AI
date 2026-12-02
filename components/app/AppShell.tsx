'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  Home,
  Library,
  CheckSquare,
  NotebookPen,
  MessagesSquare,
  Mic,
  Upload,
  CalendarDays,
  Activity,
  FileBarChart,
  CalendarClock,
  LayoutTemplate,
  BookA,
  Users,
  Settings,
  Search,
  Bell,
  Menu as MenuIcon,
  X,
  LogOut,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { NAV_SECTIONS } from '@/lib/nav';
import { PRODUCT_NAME } from '@/lib/brand';
import { api, post } from '@/lib/api';
import { LiveProvider } from '@/client/live';
import { IconButton, ButtonLink } from '@/components/ui';
import { NotificationsPanel } from './NotificationsPanel';
import { RecoveryNotice, ActiveRecordingPill } from '@/components/recording/RecoveryNotice';
import { ClosureGraceBanner } from '@/components/lifecycle/ClosureGraceBanner';

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  library: Library,
  'check-square': CheckSquare,
  notebook: NotebookPen,
  messages: MessagesSquare,
  mic: Mic,
  upload: Upload,
  calendar: CalendarDays,
  activity: Activity,
  'file-chart': FileBarChart,
  'calendar-clock': CalendarClock,
  'layout-template': LayoutTemplate,
  'book-a': BookA,
  users: Users,
};

export interface ShellUser {
  id: string;
  email: string;
  displayName: string;
  plan: 'free' | 'pro';
  emailVerified: boolean;
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/');
}

function Logo() {
  return (
    <Link href="/home" className="flex items-center gap-2.5 px-2" aria-label={`${PRODUCT_NAME} home`}>
      <span className="flex size-8 items-center justify-center rounded-full bg-action text-on-action">
        <span className="block size-2.5 rounded-full bg-recording" />
      </span>
      <span className="font-serif text-[19px] font-semibold tracking-tight">{PRODUCT_NAME}</span>
    </Link>
  );
}

function NavList({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="Primary" className="flex flex-col gap-5">
      {NAV_SECTIONS.map((section, i) => (
        <div key={i} className="flex flex-col gap-0.5">
          {section.title && <div className="label-caps px-3 pb-1.5">{section.title}</div>}
          {section.items.map((item) => {
            const Icon = ICONS[item.icon] ?? Home;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-10 items-center gap-3 rounded-full px-3 text-[14px] font-medium transition-colors',
                  active ? 'bg-surface text-fg shadow-[0_1px_0_var(--divider)]' : 'text-fg-2 hover:bg-surface/70 hover:text-fg',
                )}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawer, setDrawer] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<{ unreadNotifications: number }>('/api/me'), refetchInterval: 60_000 });
  const unread = me.data?.unreadNotifications ?? 0;
  const mobileItems = NAV_SECTIONS.flatMap((s) => s.items).filter((i) => i.mobile);
  // The recorder and Processing Center render their own recovery UI (APP01-F007.4).
  const onCapturePage = pathname.startsWith('/record') || pathname.startsWith('/processing') || pathname.startsWith('/join');

  async function signOut() {
    await post('/api/auth/sign-out');
    router.push('/sign-in');
    router.refresh();
  }

  return (
    <LiveProvider>
      <div className="flex min-h-dvh">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col gap-6 border-r border-divider px-3 py-5 lg:flex">
          <Logo />
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <NavList pathname={pathname} />
          </div>
          <div className="flex flex-col gap-0.5 border-t border-divider pt-3">
            <Link
              href="/settings/account"
              aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-3 rounded-full px-3 text-[14px] font-medium',
                pathname.startsWith('/settings') ? 'bg-surface text-fg' : 'text-fg-2 hover:bg-surface/70 hover:text-fg',
              )}
            >
              <Settings className="size-[18px]" aria-hidden /> Settings
            </Link>
            <div className="flex items-center gap-3 px-3 py-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-lavender text-[13px] font-semibold" aria-hidden>
                {user.displayName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium">{user.displayName}</div>
                <div className="truncate text-[12px] text-fg-2">{user.plan === 'pro' ? 'Pro' : 'Free'} plan</div>
              </div>
              <IconButton label="Sign out" size="sm" variant="plain" onClick={signOut}>
                <LogOut className="size-4" />
              </IconButton>
            </div>
          </div>
        </aside>

        {/* Mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <button className="absolute inset-0 bg-overlay" aria-label="Close navigation" onClick={() => setDrawer(false)} />
            <div className="canvas-field absolute inset-y-0 left-0 flex w-[80%] max-w-xs flex-col gap-6 overflow-y-auto px-3 py-5">
              <div className="flex items-center justify-between">
                <Logo />
                <IconButton label="Close" size="sm" variant="plain" onClick={() => setDrawer(false)}>
                  <X className="size-4" />
                </IconButton>
              </div>
              <NavList pathname={pathname} onNavigate={() => setDrawer(false)} />
              <Link href="/settings/account" onClick={() => setDrawer(false)} className="flex h-10 items-center gap-3 rounded-full px-3 text-[14px] font-medium text-fg-2">
                <Settings className="size-[18px]" /> Settings
              </Link>
              <button onClick={signOut} className="flex h-10 items-center gap-3 rounded-full px-3 text-left text-[14px] font-medium text-fg-2">
                <LogOut className="size-[18px]" /> Sign out
              </button>
            </div>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-divider bg-canvas/85 px-4 backdrop-blur-md sm:px-6">
            <IconButton label="Open navigation" className="lg:hidden" onClick={() => setDrawer(true)}>
              <MenuIcon className="size-[18px]" />
            </IconButton>
            <form
              role="search"
              className="relative flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                const q = new FormData(e.currentTarget).get('q');
                router.push(`/search?q=${encodeURIComponent(String(q ?? ''))}`);
              }}
            >
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
              <input
                name="q"
                type="search"
                aria-label="Search meetings, transcripts and notes"
                placeholder="Search meetings, transcripts, notes…"
                className="h-11 w-full max-w-xl rounded-full border border-divider bg-surface pl-10 pr-4 text-[14px] placeholder:text-fg-3 focus:border-accent focus:outline-none"
              />
            </form>
            {!onCapturePage && <ActiveRecordingPill />}
            <div className="relative">
              <IconButton label={unread ? `Notifications (${unread} unread)` : 'Notifications'} onClick={() => setNotifOpen((o) => !o)} aria-expanded={notifOpen}>
                <Bell className="size-[18px]" />
                {unread > 0 && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-danger" aria-hidden />}
              </IconButton>
              {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
            </div>
            <ButtonLink href="/record" variant="primary" className="hidden sm:inline-flex" icon={<Mic className="size-4" />}>
              Record
            </ButtonLink>
          </header>

          {!user.emailVerified && (
            <div className="border-b border-divider bg-warning-soft px-4 py-2 text-center text-[13px] sm:px-6">
              Confirm your email address to share meetings. Check your inbox (or the dev outbox at <Link className="underline" href="/dev/outbox">/dev/outbox</Link>).
            </div>
          )}

          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-10">
            {/* Account closure grace period: restore is offered on every page (APP02-F037). */}
            <div className="mb-4 empty:hidden">
              <ClosureGraceBanner />
            </div>
            {!onCapturePage && (
              <div className="mb-4 empty:hidden">
                <RecoveryNotice ownerId={user.id} compact={false} />
              </div>
            )}
            {children}
          </main>
        </div>

        {/* Mobile bottom bar */}
        <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 flex h-[72px] items-center justify-around border-t border-divider bg-canvas/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
          {mobileItems.slice(0, 2).map((item) => {
            const Icon = ICONS[item.icon] ?? Home;
            return (
              <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href) ? 'page' : undefined} className={cn('flex min-w-14 flex-col items-center gap-1 text-[11px] font-medium', isActive(pathname, item.href) ? 'text-fg' : 'text-fg-2')}>
                <Icon className="size-5" aria-hidden />
                {item.label.split(' ')[0]}
              </Link>
            );
          })}
          <Link href="/record" aria-label="Record" className="flex size-14 items-center justify-center rounded-full bg-action text-on-action shadow-[var(--shadow-soft)]">
            <Mic className="size-6" />
          </Link>
          {mobileItems.slice(2, 4).map((item) => {
            const Icon = ICONS[item.icon] ?? Home;
            return (
              <Link key={item.href} href={item.href} aria-current={isActive(pathname, item.href) ? 'page' : undefined} className={cn('flex min-w-14 flex-col items-center gap-1 text-[11px] font-medium', isActive(pathname, item.href) ? 'text-fg' : 'text-fg-2')}>
                <Icon className="size-5" aria-hidden />
                {item.label.split(' ')[0]}
              </Link>
            );
          })}
        </nav>
      </div>
    </LiveProvider>
  );
}
