import { describe, it, expect } from 'vitest';
import { db } from '@/server/db';
import { makeUser, makeMeeting } from '../helpers/factories';
import { sweepDue } from '@/server/services/cs16-lifecycle/deletion';
import { setRetentionDays, sweepRetention } from '@/server/services/cs18-chat/retention';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { getMeeting } from '@/server/services/cs02-core/meetings';

describe('[APP01-F025][APP01-F025.1] meeting content is exempt from personal history settings', () => {
  it('very old meetings from every capture method survive every retention sweep unless the owner discards them', () => {
    const u = makeUser();
    const sources = ['browser', 'phone', 'bot', 'imported', 'migrated'] as const;
    const yearsAgo = Date.now() - 3 * 365 * 86_400_000;
    const meetings = sources.map((source) => makeMeeting(u.id, { source, title: `Old ${source}` }));
    for (const m of meetings) db().run('UPDATE meetings SET created_at = ?, started_at = ? WHERE id = ?', [yearsAgo, yearsAgo, m.id]);

    // The most aggressive personal-history settings the app offers.
    setRetentionDays(u.id, 1);
    updateSettings(u.id, { recentlyDiscardedDays: 1 });
    sweepRetention(u.id, Date.now() + 30 * 86_400_000);
    const queued = sweepDue();

    expect(queued).toBe(0);
    for (const m of meetings) expect(getMeeting(m.id)).toMatchObject({ lifecycle_state: 'active' });
  });
});
