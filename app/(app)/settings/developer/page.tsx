import { requireUser } from '@/server/lib/page-auth';
import { DeveloperTools } from './DeveloperTools';

export const metadata = { title: 'Developer tools' };

/** Settings → Developer tools: MCP AI agent connection (APP01-F077, F077.1) and the command-line tool (APP01-F076). Both OFF by default. */
export default async function DeveloperSettingsPage() {
  await requireUser('/settings/developer');
  return <DeveloperTools />;
}
