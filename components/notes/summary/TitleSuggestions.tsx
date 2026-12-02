'use client';

/**
 * APP07-F045 intelligent titles: the AI title is applied automatically only when the meeting had no title;
 * otherwise the suggestions (produced inside the notes call) are offered here and applied only on request.
 */
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { useToast } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';

export function TitleSuggestions({ meetingId, suggestions, onChanged }: { meetingId: string; suggestions: string[]; onChanged: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  if (!suggestions.length) return null;

  async function apply(title: string) {
    setBusy(title);
    try {
      await post(`/api/meetings/${meetingId}/notes/titles`, { title });
      toast('Title updated', 'success');
      onChanged();
      router.refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not change the title', 'danger');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-divider bg-surface px-4 py-3">
      <div className="flex items-center gap-2 text-[13px] font-medium text-fg">
        <Sparkles className="size-4 text-accent-fg" aria-hidden />
        Suggested titles
        <span className="font-normal text-fg-2">— your current title is kept unless you choose one.</span>
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Suggested titles">
        {suggestions.map((t) => (
          <li key={t}>
            <button
              type="button"
              disabled={!!busy}
              onClick={() => void apply(t)}
              className="inline-flex min-h-9 items-center rounded-full border border-divider bg-surface-2 px-3.5 text-left text-[13px] text-fg transition-colors hover:bg-surface-3 disabled:opacity-50"
              aria-label={`Use the title “${t}”`}
            >
              {busy === t ? 'Applying…' : t}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
