'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Contact as ContactIcon, Lock, Plus, Trash2 } from 'lucide-react';
import { api, del, post } from '@/lib/api';
import { Banner, Button, ConfirmDialog, EmptyState, Field, IconButton, Input, InsetGroup, Skeleton, Switch, useToast } from '@/components/ui';
import { useSettings } from '@/components/app/useSettings';

/**
 * Private contacts for speaker matching (APP07-F003.1, APP07-F010). Explicit, revocable permission
 * (setting `contactMatchingEnabled`); names only; the Contact Picker API is used where the browser
 * supports it (user picks contacts each time — no background address-book access).
 */
interface Contact {
  id: string;
  name: string;
  aliases: string[];
  source: 'manual' | 'contact_picker';
}

type PickerContact = { name?: string[] };
type ContactsManagerApi = { select(props: string[], opts?: { multiple?: boolean }): Promise<PickerContact[]> };

const noopSubscribe = () => () => {};

function contactPicker(): ContactsManagerApi | null {
  if (typeof navigator === 'undefined') return null;
  const c = (navigator as Navigator & { contacts?: ContactsManagerApi }).contacts;
  return c && typeof c.select === 'function' ? c : null;
}

export function ContactsManager() {
  const qc = useQueryClient();
  const toast = useToast();
  const { settings, save } = useSettings();
  const q = useQuery({ queryKey: ['speakers', 'contacts'], queryFn: () => api<{ contacts: Contact[] }>('/api/speakers/contacts') });
  const [name, setName] = React.useState('');
  const [confirmAll, setConfirmAll] = React.useState(false);
  // Feature detection after hydration (server render: no picker).
  const hasPicker = React.useSyncExternalStore(
    noopSubscribe,
    () => !!contactPicker(),
    () => false,
  );
  const picker = hasPicker ? contactPicker() : null;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['speakers', 'contacts'] });
    qc.invalidateQueries({ queryKey: ['meeting'] });
  };
  const add = useMutation({
    mutationFn: (v: { contacts: { name: string }[]; source: 'manual' | 'contact_picker' }) => post<{ added: number }>('/api/speakers/contacts', v),
    onSuccess: (d) => {
      setName('');
      refresh();
      toast(d.added ? `Added ${d.added} contact${d.added === 1 ? '' : 's'}` : 'Already in your contacts');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => del(`/api/speakers/contacts/${id}`),
    onSuccess: () => {
      refresh();
      toast('Contact deleted, along with any speaker names that came from it');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const removeAll = useMutation({
    mutationFn: () => del<{ deleted: number }>('/api/speakers/contacts'),
    onSuccess: () => {
      setConfirmAll(false);
      refresh();
      toast('All private contacts and contact names were deleted');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  async function pick() {
    if (!picker) return;
    try {
      const picked = await picker.select(['name'], { multiple: true });
      const contacts = picked.map((p) => ({ name: (p.name?.[0] ?? '').trim() })).filter((c) => c.name);
      if (contacts.length) add.mutate({ contacts: contacts.slice(0, 500), source: 'contact_picker' });
    } catch {
      toast('Contacts were not shared', 'info');
    }
  }

  const enabled = !!settings?.contactMatchingEnabled;
  return (
    <div className="flex flex-col gap-4">
      <InsetGroup
        title="Private contacts"
        footer="Contact names are only ever shown to you. People you share with, exports (unless you choose otherwise), search for others, notifications, integrations and AI requests see “Speaker N”. A contact match is a suggestion you confirm — never automatic."
      >
        <div className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <div className="text-[14px] font-medium" id="contact-matching-label">
              Match speakers to my private contacts
            </div>
            <div className="mt-0.5 text-[12.5px] text-fg-2">Matching happens on your account only. Turn off any time; existing contact names stay until you delete them.</div>
          </div>
          {settings ? <Switch label="Match speakers to my private contacts" checked={enabled} onChange={(v) => save({ contactMatchingEnabled: v })} /> : <Skeleton className="h-7 w-12" />}
        </div>
      </InsetGroup>

      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) add.mutate({ contacts: [{ name }], source: 'manual' });
        }}
      >
        <div className="flex-1">
          <Field label="Add a contact" htmlFor="contact-name" hint="Only the name is stored.">
            <Input id="contact-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </Field>
        </div>
        <Button type="submit" icon={<Plus className="size-4" />} loading={add.isPending && !picker} disabled={!name.trim()}>
          Add
        </Button>
        {picker && (
          <Button type="button" icon={<ContactIcon className="size-4" />} onClick={pick}>
            Choose from device contacts
          </Button>
        )}
      </form>
      {!picker && <p className="text-[12.5px] text-fg-2">This browser does not offer a contact picker, so add names by hand.</p>}

      {q.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : !q.data?.contacts.length ? (
        <EmptyState icon={<Lock className="size-5" />} title="No private contacts" description="Add people you meet with to get private name suggestions for speakers." />
      ) : (
        <>
          <ul className="divide-y divide-divider rounded-[20px] border border-divider bg-surface">
            {q.data.contacts.map((c) => (
              <li key={c.id} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
                <span className="truncate text-[14px]">{c.name}</span>
                <IconButton label={`Delete ${c.name}`} size="sm" variant="plain" onClick={() => remove.mutate(c.id)} disabled={remove.isPending}>
                  <Trash2 className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
          <div>
            <Button variant="danger" size="sm" icon={<Trash2 className="size-4" />} onClick={() => setConfirmAll(true)}>
              Delete all contacts and contact names
            </Button>
          </div>
        </>
      )}
      {!enabled && (q.data?.contacts.length ?? 0) > 0 && <Banner tone="info">Matching is off, so no new contact suggestions are made. You can still assign a contact to a speaker yourself.</Banner>}
      <ConfirmDialog
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        onConfirm={() => removeAll.mutate()}
        loading={removeAll.isPending}
        tone="danger"
        title="Delete all private contacts?"
        description="Every contact is deleted and any speaker shown with a contact name goes back to its previous name or “Speaker N”."
        confirmLabel="Delete all"
      />
    </div>
  );
}
