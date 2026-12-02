'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { post, ApiClientError } from '@/lib/api';
import { Button, Dialog, Field, Input, Select, Textarea, useToast } from '@/components/ui';
import { ACTION_CATEGORIES, type ActionCategory } from './model';

/** Manual creation (APP01-F052). A user-created item is an explicit commitment. */
export function NewActionDialog({ open, onClose, meetingId, meetings }: { open: boolean; onClose: () => void; meetingId?: string; meetings: { id: string; title: string }[] }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [title, setTitle] = React.useState('');
  const [detail, setDetail] = React.useState('');
  const [category, setCategory] = React.useState<ActionCategory>('assigned_action');
  const [meeting, setMeeting] = React.useState(meetingId ?? '');
  const [due, setDue] = React.useState('');
  const [mine, setMine] = React.useState(true);
  const [ownerName, setOwnerName] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Mounted only while open, so every opening starts with a clean form.
  async function create() {
    if (!title.trim()) {
      setError('Give the item a title.');
      return;
    }
    setBusy(true);
    try {
      await post('/api/actions', {
        title,
        detail: detail || null,
        category,
        meetingId: meetingId ?? (meeting || null),
        dueAt: due ? new Date(`${due}T17:00:00`).getTime() : null,
        ownerIsMe: mine,
        ownerDisplay: mine ? null : ownerName || null,
      });
      qc.invalidateQueries({ queryKey: ['actions'] });
      toast('Added to your Action Center', 'success');
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not add this item');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New action"
      description="Add something to follow up on. Items you add yourself count as accepted."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={create} loading={busy}>
            Add
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <Field label="Title" htmlFor="na-title" error={error}>
          <Input id="na-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={300} autoFocus />
        </Field>
        <Field label="Details (optional)" htmlFor="na-detail">
          <Textarea id="na-detail" rows={3} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={4000} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Category" htmlFor="na-cat">
            <Select id="na-cat" value={category} onChange={(e) => setCategory(e.target.value as ActionCategory)}>
              {ACTION_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date (optional)" htmlFor="na-due">
            <Input id="na-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </Field>
        </div>
        {!meetingId && (
          <Field label="Meeting (optional)" htmlFor="na-meeting">
            <Select id="na-meeting" value={meeting} onChange={(e) => setMeeting(e.target.value)}>
              <option value="">Not linked to a meeting</option>
              {meetings.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-[13px] font-medium">Owner</legend>
          <div className="flex flex-wrap gap-4 text-[14px]">
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="na-owner" checked={mine} onChange={() => setMine(true)} /> Me
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="na-owner" checked={!mine} onChange={() => setMine(false)} /> Someone else
            </label>
          </div>
          {!mine && (
            <Field label="Their name" htmlFor="na-owner-name">
              <Input id="na-owner-name" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} maxLength={80} />
            </Field>
          )}
        </fieldset>
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Dialog>
  );
}
