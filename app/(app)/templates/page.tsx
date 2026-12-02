import { requireUser } from '@/server/lib/page-auth';
import { TemplatesLibrary } from '@/components/notes/templates/TemplatesLibrary';
import { LIBRARY_TYPES, type LibraryType } from '@/components/notes/template-config';

export const metadata = { title: 'Templates' };

/**
 * Template and Prompt Library (X-08; APP01-F039 incl. merged F040/F041/F046/F047/F049/F050).
 * One typed library: note templates, MindNote templates, report templates and checklist scorecards.
 */
export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  await requireUser('/templates');
  const sp = await searchParams;
  const raw = typeof sp.type === 'string' ? sp.type : '';
  const initialType: LibraryType = (LIBRARY_TYPES as readonly string[]).includes(raw) ? (raw as LibraryType) : 'note';
  return <TemplatesLibrary initialType={initialType} />;
}
