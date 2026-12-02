import { describe, expect, it } from 'vitest';
import { parseEmailList, domainOf } from '@/components/share/parse';

describe('[APP07-F033.2] share sheet: pasted lists of emails', () => {
  it('splits commas, semicolons, spaces and new lines; lower-cases and de-duplicates', () => {
    const r = parseEmailList('Ann@Acme.test, bob@acme.test;carol@partner.test\n ann@acme.test  dave@x.io');
    expect(r.emails).toEqual(['ann@acme.test', 'bob@acme.test', 'carol@partner.test', 'dave@x.io']);
    expect(r.invalid).toEqual([]);
  });

  it('understands "Name <email>" lists pasted from mail clients and mailto: links', () => {
    const r = parseEmailList('"Smith, Ann" <ann@acme.test>, Bob Jones <bob@acme.test>; mailto:carol@acme.test');
    expect(r.emails.sort()).toEqual(['ann@acme.test', 'bob@acme.test', 'carol@acme.test']);
  });

  it('reports what it could not parse instead of silently dropping it', () => {
    const r = parseEmailList('good@acme.test, not-an-email, @nope.test');
    expect(r.emails).toEqual(['good@acme.test']);
    expect(r.invalid).toEqual(['not-an-email', '@nope.test']);
  });

  it('[APP07-F033] internal vs external is decided by email domain', () => {
    expect(domainOf('Ann@ACME.test')).toBe('acme.test');
  });
});
