'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MoreHorizontal, Pencil, Mic, Trash2, Share2, Download, Scissors, Check, X, MessagesSquare, SpellCheck } from 'lucide-react';
import { IconButton, Menu, Pill, Input, useToast, ConfirmDialog } from '@/components/ui';
import { formatDateTime, formatDuration } from '@/lib/format';
import { patch, post, ApiClientError } from '@/lib/api';

const SOURCE_LABEL: Record<string, string> = {
  browser: 'Browser',
  desktop: 'Desktop',
  phone: 'Phone',
  bot: 'Bot',
  watch: 'Watch',
  imported: 'Imported file',
  migrated: 'Migrated',
};

const STATUS_LABEL: Record<string, { label: string; tone: 'neutral' | 'progress' | 'success' | 'warning' | 'danger' }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  recording: { label: 'Recording', tone: 'progress' },
  uploading: { label: 'Uploading', tone: 'progress' },
  audio_ready: { label: 'Audio saved', tone: 'neutral' },
  no_audio: { label: 'No audio recorded', tone: 'warning' },
  // Same wording as the processing machine (X-05, APP01-F007.6).
  needs_approval: { label: 'Needs Your Approval', tone: 'warning' },
  processing: { label: 'Processing', tone: 'progress' },
  awaiting_device_transcription: { label: 'Transcribe on this device', tone: 'warning' },
  transcribing: { label: 'Transcribing', tone: 'progress' },
  transcript_ready: { label: 'Transcript Ready', tone: 'success' },
  generating_notes: { label: 'Generating Notes', tone: 'progress' },
  ready: { label: 'Ready', tone: 'success' },
  notes_ready: { label: 'AI Notes Ready', tone: 'success' },
  failed: { label: 'Needs attention', tone: 'danger' },
};

export interface HeaderMeeting {
  id: string;
  title: string;
  titleSource: string;
  source: string;
  status: string;
  startedAt: number | null;
  durationMs: number;
  lifecycleState: string;
  rowVersion: number;
  processingMode: string;
}

export function MeetingHeader({ meeting }: { meeting: HeaderMeeting }) {
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = React.useState(false);
  const [title, setTitle] = React.useState(meeting.title);
  const [saving, setSaving] = React.useState(false);
  const [confirmDiscard, setConfirmDiscard] = React.useState(false);
  const status = STATUS_LABEL[meeting.status] ?? { label: meeting.status, tone: 'neutral' as const };

  async function saveTitle() {
    setSaving(true);
    try {
      await patch(`/api/meetings/${meeting.id}`, { title, rowVersion: meeting.rowVersion });
      setEditing(false);
      router.refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not rename', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function discard() {
    try {
      await post(`/api/meetings/${meeting.id}/discard`);
      toast('Moved to Recently Discarded');
      router.push('/meetings');
      router.refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not discard', 'danger');
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Link href="/meetings" className="inline-flex w-fit items-center gap-1.5 text-[13px] text-fg-2 hover:text-fg">
        <ArrowLeft className="size-4" /> Meetings
      </Link>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void saveTitle();
              }}
            >
              <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Meeting title" autoFocus maxLength={200} />
              <IconButton label="Save title" type="submit" disabled={saving}>
                <Check className="size-4" />
              </IconButton>
              <IconButton label="Cancel" type="button" onClick={() => { setEditing(false); setTitle(meeting.title); }}>
                <X className="size-4" />
              </IconButton>
            </form>
          ) : (
            <h1 className="font-serif text-[26px] font-semibold leading-tight tracking-tight sm:text-[30px]">{meeting.title}</h1>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
            <span>{formatDateTime(meeting.startedAt)}</span>
            {meeting.durationMs > 0 && <span>· {formatDuration(meeting.durationMs)}</span>}
            <Pill>{SOURCE_LABEL[meeting.source] ?? meeting.source}</Pill>
            <Pill tone={status.tone}>{status.label}</Pill>
            {meeting.titleSource === 'fallback' && <Pill tone="warning">Untitled</Pill>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <IconButton label="Share" onClick={() => router.push(`/meetings/${meeting.id}/share`)}>
            <Share2 className="size-4" />
          </IconButton>
          <Menu
            trigger={(p) => (
              <IconButton label="More actions" {...p}>
                <MoreHorizontal className="size-4" />
              </IconButton>
            )}
            items={[
              { label: 'Rename', icon: <Pencil className="size-4" />, onSelect: () => setEditing(true) },
              { label: 'Resume recording', icon: <Mic className="size-4" />, onSelect: () => router.push(`/record?resume=${meeting.id}`) },
              { label: 'Export', icon: <Download className="size-4" />, onSelect: () => router.push(`/meetings/${meeting.id}/export`) },
              { label: 'Redact sensitive content', icon: <Scissors className="size-4" />, onSelect: () => router.push(`/meetings/${meeting.id}/redact`) },
              // UF-02: a Meeting Room is a chat for this meeting; access still comes from the sharing policy.
              { label: 'Open Meeting Room', icon: <MessagesSquare className="size-4" />, onSelect: () => router.push(`/chat?room=${meeting.id}`) },
              { label: 'Words & clean-up', icon: <SpellCheck className="size-4" />, onSelect: () => router.push(`/dictionary/meetings/${meeting.id}`) },
              'separator',
              { label: 'Discard meeting', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => setConfirmDiscard(true) },
            ]}
          />
        </div>
      </div>
      <ConfirmDialog
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          void discard();
        }}
        tone="danger"
        title="Discard this meeting?"
        description="It moves to Recently Discarded, where you can restore it. Shared links are revoked straight away and it disappears from search and the Action Center."
        confirmLabel="Discard"
      />
    </div>
  );
}
