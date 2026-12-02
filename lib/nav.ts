/**
 * Primary navigation (owner web app). Defined once so modules never edit the shell.
 * Icons are lucide icon names resolved in components/app/AppShell.tsx.
 */
export interface NavItem {
  href: string;
  label: string;
  icon: string;
  /** Shown in the mobile bottom bar. */
  mobile?: boolean;
}

export const NAV_SECTIONS: { title: string | null; items: NavItem[] }[] = [
  {
    title: null,
    items: [
      { href: '/home', label: 'Home', icon: 'home', mobile: true },
      { href: '/meetings', label: 'Meetings', icon: 'library', mobile: true },
      { href: '/actions', label: 'Action Center', icon: 'check-square', mobile: true },
      { href: '/diary', label: 'Office Diary', icon: 'notebook' },
      { href: '/chat', label: 'Team Chat', icon: 'messages', mobile: true },
    ],
  },
  {
    title: 'Capture',
    items: [
      { href: '/record', label: 'Record', icon: 'mic' },
      { href: '/import', label: 'Import', icon: 'upload' },
      { href: '/upcoming', label: 'Upcoming & bots', icon: 'calendar' },
      { href: '/processing', label: 'Processing', icon: 'activity' },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { href: '/reports', label: 'Reports', icon: 'file-chart' },
      { href: '/scheduler', label: 'Scheduler', icon: 'calendar-clock' },
      { href: '/templates', label: 'Templates', icon: 'layout-template' },
      { href: '/dictionary', label: 'Dictionary', icon: 'book-a' },
      { href: '/shared', label: 'Shared with me', icon: 'users' },
    ],
  },
];

export const SETTINGS_SECTIONS: { href: string; label: string; group: string }[] = [
  { href: '/settings/account', label: 'Account', group: 'You' },
  { href: '/settings/plan', label: 'Plan & usage', group: 'You' },
  { href: '/settings/budgets', label: 'Budgets', group: 'You' },
  { href: '/settings/notifications', label: 'Notifications', group: 'You' },
  { href: '/settings/appearance', label: 'Appearance', group: 'You' },
  { href: '/settings/engines', label: 'Transcription & AI', group: 'Processing' },
  { href: '/settings/keys', label: 'Your API keys', group: 'Processing' },
  { href: '/settings/local-only', label: 'Local Only', group: 'Processing' },
  { href: '/settings/recording', label: 'Recording', group: 'Processing' },
  { href: '/settings/speakers', label: 'Speakers', group: 'Processing' },
  { href: '/settings/sharing', label: 'Sharing', group: 'Privacy' },
  { href: '/settings/privacy', label: 'Privacy & data', group: 'Privacy' },
  { href: '/settings/calendar', label: 'Calendar & integrations', group: 'Connections' },
  { href: '/settings/developer', label: 'Developer tools', group: 'Connections' },
  { href: '/settings/close-account', label: 'Close account', group: 'Account' },
];
