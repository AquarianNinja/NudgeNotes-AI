import { requireUser } from '@/server/lib/page-auth';
import { TemplateEditor } from '@/components/notes/templates/TemplateEditor';

export const metadata = { title: 'Edit template' };

/** Template editor (APP01-F039): every save is a new template version; past notes keep theirs (APP01-F039.1). */
export default async function TemplateEditorPage({ params }: { params: Promise<{ templateId: string }> }) {
  const { templateId } = await params;
  await requireUser(`/templates/${templateId}`);
  return <TemplateEditor templateId={templateId} />;
}
