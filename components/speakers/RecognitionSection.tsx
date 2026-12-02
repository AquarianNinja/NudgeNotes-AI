'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fingerprint, Trash2 } from 'lucide-react';
import { api, del, post } from '@/lib/api';
import { Banner, Button, Card, CardHeader, ConfirmDialog, Field, Input, Pill, Skeleton, useToast } from '@/components/ui';

/**
 * Speaker Recognition and Learning (APP07-F012) — Speaker Profile Management + consent capture.
 * Behind the `biometric_recognition` flag (off until RG-02 legal/privacy sign-off). While off the
 * section explains why it is unavailable; nothing can be enrolled and no matching runs.
 */
interface ProfilesResponse {
  status: { enabled: boolean; gate: string; gatePassed: boolean; message: string };
  profiles: { id: string; name: string; examples: number; versions: number; createdAt: number }[];
}

export function RecognitionSection() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['speakers', 'profiles'], queryFn: () => api<ProfilesResponse>('/api/speakers/profiles') });
  const [name, setName] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const [withdraw, setWithdraw] = React.useState<{ id: string; name: string } | null>(null);
  const enrol = useMutation({
    mutationFn: () => post('/api/speakers/profiles', { displayName: name, consentConfirmed: consent }),
    onSuccess: () => {
      setName('');
      setConsent(false);
      qc.invalidateQueries({ queryKey: ['speakers', 'profiles'] });
      toast('Profile created. It learns only from examples you verify.', 'success');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => del(`/api/speakers/profiles/${id}`),
    onSuccess: () => {
      setWithdraw(null);
      qc.invalidateQueries({ queryKey: ['speakers', 'profiles'] });
      toast('Profile and its voice data deleted');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <Fingerprint className="size-4" aria-hidden /> Speaker recognition and learning
          </span>
        }
        subtitle="Recognise people who agreed to be enrolled, across meetings."
        actions={q.data && <Pill tone={q.data.status.enabled ? 'success' : 'neutral'}>{q.data.status.enabled ? 'On' : 'Unavailable'}</Pill>}
      />
      <div className="flex flex-col gap-4 px-5 pb-5 pt-4">
        {q.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : !q.data?.status.enabled ? (
          <Banner tone="info" title="Not available yet">
            {q.data?.status.message ?? 'This feature needs legal and privacy sign-off before it can be used.'} Until then no voice profiles can be created and nobody is recognised. Speakers in each meeting are still detected and
            can be named by you, from conversation clues, or from your private contacts.
          </Banner>
        ) : (
          <>
            <p className="text-[13px] text-fg-2">
              Profiles store an encrypted voice summary built only from examples you verify. Uncertain matches stay “Speaker N” and are offered as suggestions. This is separate from recording consent.
            </p>
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && consent) enrol.mutate();
              }}
            >
              <Field label="Person’s name" htmlFor="profile-name">
                <Input id="profile-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
              </Field>
              <label className="flex items-start gap-3 text-[13.5px]">
                <input type="checkbox" className="mt-0.5 size-5 accent-[var(--accent)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>I told this person how their voice will be used and they agreed to be recognised (or another legal basis applies). They can withdraw at any time.</span>
              </label>
              <div>
                <Button type="submit" variant="primary" disabled={!name.trim() || !consent} loading={enrol.isPending}>
                  Enrol
                </Button>
              </div>
            </form>
            {q.data.profiles.length > 0 && (
              <ul className="divide-y divide-divider rounded-[20px] border border-divider">
                {q.data.profiles.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-medium">{p.name}</div>
                      <div className="text-[12.5px] text-fg-2">
                        {p.examples} verified example{p.examples === 1 ? '' : 's'} · {p.versions} version{p.versions === 1 ? '' : 's'}
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setWithdraw({ id: p.id, name: p.name })}>
                      Withdraw
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      <ConfirmDialog
        open={!!withdraw}
        onClose={() => setWithdraw(null)}
        onConfirm={() => withdraw && remove.mutate(withdraw.id)}
        loading={remove.isPending}
        tone="danger"
        title={`Withdraw ${withdraw?.name ?? ''}?`}
        description="Their voice profile, all versions and verified examples are deleted, and names recognised from it are removed."
        confirmLabel="Withdraw and delete"
      />
    </Card>
  );
}
