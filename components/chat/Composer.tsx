'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Paperclip, SendHorizontal, Share2, WifiOff } from 'lucide-react';
import { ApiClientError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { IconButton, useToast } from '@/components/ui';
import { drafts } from '@/client/chat/storage';
import { newClientMsgId } from '@/client/chat/send-queue';
import type { PersonDto } from './chat-api';

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_CHARS = 4000;

/**
 * Message composer (UF-02 R1): offline drafts (IndexedDB), queued sending, @mentions of members,
 * small-file attachments (≤ 25 MB) and the share-meeting entry point.
 */
export function Composer({
  conversationId,
  members,
  meId,
  online,
  persistent,
  onSend,
  onShare,
}: {
  conversationId: string;
  members: PersonDto[];
  meId: string;
  online: boolean;
  persistent: boolean;
  onSend: (body: string, mentions: string[]) => Promise<void>;
  onShare: () => void;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [text, setText] = React.useState('');
  const [loaded, setLoaded] = React.useState(false);
  const [mentionIds, setMentionIds] = React.useState<string[]>([]);
  const [suggest, setSuggest] = React.useState<{ query: string; start: number } | null>(null);
  const [active, setActive] = React.useState(0);
  const [uploading, setUploading] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();

  // Restore the offline draft for this conversation.
  React.useEffect(() => {
    let alive = true;
    void drafts.get(conversationId).then((t) => {
      if (!alive) return;
      setText(t);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [conversationId]);

  // Save the draft as you type (debounced).
  React.useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => void drafts.set(conversationId, text), 400);
    return () => clearTimeout(t);
  }, [text, conversationId, loaded]);

  // Grow with content up to ~6 lines.
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const others = members.filter((m) => m.id !== meId);
  const matches = suggest ? others.filter((m) => m.displayName.toLowerCase().startsWith(suggest.query.toLowerCase())).slice(0, 6) : [];

  function updateSuggest(value: string, caret: number) {
    const before = value.slice(0, caret);
    const m = /(^|\s)@([\p{L}\p{N}._-]{0,30})$/u.exec(before);
    if (m && others.length) {
      setSuggest({ query: m[2], start: caret - m[2].length - 1 });
      setActive(0);
    } else setSuggest(null);
  }

  function pick(p: PersonDto) {
    if (!suggest) return;
    const el = ref.current;
    const caret = el?.selectionStart ?? text.length;
    const next = `${text.slice(0, suggest.start)}@${p.displayName} ${text.slice(caret)}`;
    setText(next);
    setMentionIds((cur) => [...new Set([...cur, p.id])]);
    setSuggest(null);
    requestAnimationFrame(() => {
      const pos = suggest.start + p.displayName.length + 2;
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  }

  async function submit() {
    const body = text.trim();
    if (!body) return;
    if (body.length > MAX_CHARS) {
      toast(`Messages can be up to ${MAX_CHARS} characters.`, 'danger');
      return;
    }
    // Only mentions whose @Name is still in the text count.
    const mentions = mentionIds.filter((id) => {
      const p = others.find((o) => o.id === id);
      return p && body.includes(`@${p.displayName}`);
    });
    setText('');
    setMentionIds([]);
    await drafts.set(conversationId, '');
    await onSend(body, mentions);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (suggest && matches.length) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => (a + 1) % matches.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => (a - 1 + matches.length) % matches.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        pick(matches[active]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggest(null);
        return;
      }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  async function upload(file: File) {
    if (!online) {
      toast('You’re offline. Files can be sent once you reconnect.', 'danger');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      toast('Files can be up to 25 MB.', 'danger');
      return;
    }
    setUploading(file.name);
    const fd = new FormData();
    fd.set('file', file);
    fd.set('clientMsgId', newClientMsgId());
    try {
      const res = await fetch(`/api/chat/conversations/${conversationId}/files`, { method: 'POST', body: fd, credentials: 'same-origin' });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
        throw new ApiClientError(res.status, j?.error?.code ?? 'http_error', j?.error?.message ?? 'Upload failed.');
      }
      qc.invalidateQueries({ queryKey: ['chat'] });
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Upload failed. Check your connection and try again.', 'danger');
    } finally {
      setUploading(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="border-t border-divider bg-surface px-3 pb-3 pt-2">
      {(!online || !persistent) && (
        <p className="mb-2 flex items-center gap-1.5 px-1 text-[12px] text-fg-2" role="status">
          <WifiOff className="size-3.5" aria-hidden />
          {!online ? 'You’re offline. Messages are queued on this device and sent when you reconnect.' : 'This browser can’t store drafts offline; unsent messages are lost if you close the tab.'}
        </p>
      )}
      {uploading && (
        <p className="mb-2 px-1 text-[12px] text-fg-2" role="status">
          Uploading {uploading}…
        </p>
      )}
      <div className="relative flex items-end gap-1.5">
        <IconButton label="Attach a file (up to 25 MB)" variant="plain" onClick={() => fileRef.current?.click()} disabled={!!uploading}>
          <Paperclip className="size-[18px]" />
        </IconButton>
        <input ref={fileRef} type="file" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
        <IconButton label="Share meeting content" variant="plain" onClick={onShare}>
          <Share2 className="size-[18px]" />
        </IconButton>
        <div className="relative min-w-0 flex-1">
          <label htmlFor={`${listId}-input`} className="sr-only">
            Message
          </label>
          <textarea
            id={`${listId}-input`}
            ref={ref}
            rows={1}
            value={text}
            maxLength={MAX_CHARS + 200}
            placeholder="Write a message — @ to mention"
            onChange={(e) => {
              setText(e.target.value);
              updateSuggest(e.target.value, e.target.selectionStart);
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setTimeout(() => setSuggest(null), 150)}
            role="combobox"
            aria-expanded={!!(suggest && matches.length)}
            aria-controls={`${listId}-mentions`}
            aria-autocomplete="list"
            aria-activedescendant={suggest && matches.length ? `${listId}-m-${matches[active]?.id}` : undefined}
            className="block max-h-40 min-h-11 w-full resize-none rounded-[22px] border border-divider bg-surface-2 px-4 py-2.5 text-[15px] text-fg placeholder:text-fg-3 focus:border-accent focus:outline-none"
          />
          {suggest && matches.length > 0 && (
            <ul id={`${listId}-mentions`} role="listbox" aria-label="Mention someone" className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-2xl border border-divider bg-surface p-1 shadow-[var(--shadow-soft)]">
              {matches.map((m, i) => (
                <li
                  key={m.id}
                  id={`${listId}-m-${m.id}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(m);
                  }}
                  className={cn('cursor-pointer rounded-xl px-3 py-2 text-[14px]', i === active ? 'bg-surface-2' : '')}
                >
                  {m.displayName}
                </li>
              ))}
            </ul>
          )}
        </div>
        <IconButton label="Send message" variant="solid" onClick={() => void submit()} disabled={!text.trim()}>
          <SendHorizontal className="size-[18px]" />
        </IconButton>
      </div>
    </div>
  );
}
