import { authed, notFound } from '@/server/lib/http';
import { getItemDetail, getItemVersionConfig, previewOutline } from '@/server/services/cs10-ai/library';
import { notesEstimate } from '@/server/services/cs10-ai/notes';
import { mindNoteEstimate } from '@/server/services/cs10-ai/mindnote';
import { insightsEstimate } from '@/server/services/cs10-ai/insights';
import type { TemplatePreviewDTO } from '@/components/notes/types';

type P = { templateId: string };

/** Preview before generation (APP01-F039): structure + settings, plus a cost estimate for a meeting. No AI call. */
export const GET = authed<undefined, P>({}, async ({ req, user, params }): Promise<TemplatePreviewDTO> => {
  const item = getItemDetail(user.id, params.templateId);
  const versionId = req.nextUrl.searchParams.get('versionId') ?? item.currentVersionId;
  if (!versionId) throw notFound('Template version not found');
  const { config } = getItemVersionConfig(user.id, item.id, versionId);
  const meetingId = req.nextUrl.searchParams.get('meetingId');
  let estimate: TemplatePreviewDTO['estimate'] = null;
  if (meetingId) {
    if (item.type === 'note') estimate = notesEstimate(user.id, meetingId, { templateId: item.id });
    else if (item.type === 'mindnote') estimate = mindNoteEstimate(user.id, meetingId, item.id);
    else if (item.type === 'scorecard_section') estimate = insightsEstimate(user.id, meetingId, 'scorecard', item.id);
  }
  return { templateId: item.id, versionId, name: item.name, ...previewOutline(item.type, config), estimate };
});
