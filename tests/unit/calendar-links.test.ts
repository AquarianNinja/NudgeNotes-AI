import { describe, expect, it } from 'vitest';
import { classifyMeetingUrl, detectMeetingLink, findPasscode, unwrapLink } from '@/server/services/cs13-calendar/links';

describe('[APP02-F004][APP02-F007] meeting link allow-list corpus', () => {
  const accepted: [string, string][] = [
    ['https://us02web.zoom.us/j/81234567890?pwd=abcDEF123', 'zoom'],
    ['https://zoom.us/j/9876543210', 'zoom'],
    ['https://acme.zoom.us/my/jane.doe', 'zoom'],
    ['https://zoom.us/w/91234567890?tk=x', 'zoom'],
    ['https://meet.google.com/abc-defg-hij', 'google_meet'],
    ['meet.google.com/xyz-abcd-efg', 'google_meet'],
    ['https://teams.microsoft.com/l/meetup-join/19%3ameeting_ABC%40thread.v2/0?context=%7b%7d', 'microsoft_teams'],
    ['https://teams.microsoft.com/meet/2847562190?p=Ab12Cd', 'microsoft_teams'],
    ['https://teams.live.com/meet/9378461927', 'microsoft_teams'],
    ['https://acme.webex.com/meet/jane', 'webex'],
    ['https://acme.webex.com/acme/j.php?MTID=m1234567890abcdef', 'webex'],
    ['https://meet.goto.com/123456789', 'goto'],
    ['https://global.gotomeeting.com/join/987654321', 'goto'],
    ['https://gotomeet.me/janedoe', 'goto'],
  ];
  it.each(accepted)('accepts %s as %s', (url, platform) => {
    const c = classifyMeetingUrl(url);
    expect(c.ok).toBe(true);
    if (c.ok) expect(c.platform).toBe(platform);
  });

  const rejected: [string, RegExp][] = [
    ['https://example.com/meeting', /Not a supported meeting service/],
    ['https://zoom.us/s/81234567890', /host start link/],
    ['https://zoom.us/meeting/register/tJ0abc', /registration/i],
    ['https://zoom.us/rec/share/abc', /recording link/],
    ['https://zoom.us/download', /not a meeting join link/],
    ['https://acme.zoomgov.com/j/1234567890', /Government/],
    ['https://meet.google.com/landing', /does not point to a meeting/],
    ['https://teams.microsoft.com/l/channel/19%3aabc/General', /channel or chat/],
    ['https://webex.com/pricing', /not a meeting join link/],
    ['http://zoom.us/j/81234567890', /https/],
    ['https://user:pass@zoom.us/j/81234567890', /credentials/],
    ['not a url at all', /Not a supported|valid web link/],
  ];
  it.each(rejected)('rejects %s with a reason', (url, reason) => {
    const c = classifyMeetingUrl(url);
    expect(c.ok).toBe(false);
    if (!c.ok) expect(c.reason).toMatch(reason);
  });

  it('unwraps Outlook Safe Links and Google redirects before classifying', () => {
    const safe = `https://eur01.safelinks.protection.outlook.com/?url=${encodeURIComponent('https://zoom.us/j/81234567890')}&data=x`;
    expect(unwrapLink(safe)).toBe('https://zoom.us/j/81234567890');
    expect(classifyMeetingUrl(`https://www.google.com/url?q=${encodeURIComponent('https://meet.google.com/abc-defg-hij')}`).ok).toBe(true);
  });
});

describe('[APP02-F004] smart detection: real links over default links, passcodes, override', () => {
  it('prioritises the Zoom link typed into the invite over the default Google Meet link', () => {
    const r = detectMeetingLink({
      description: '<p>Join Zoom Meeting<br><a href="https://us02web.zoom.us/j/81234567890">https://us02web.zoom.us/j/81234567890</a><br>Meeting ID: 812 3456 7890<br>Passcode: 482913</p>',
      conference: [{ uri: 'https://meet.google.com/abc-defg-hij' }],
    });
    expect(r.chosen?.platform).toBe('zoom');
    expect(r.chosen?.passcode).toBe('482913');
    expect(r.candidates.map((c) => c.platform)).toEqual(['zoom', 'google_meet']);
  });

  it('prefers the location field over the description, and the default conference link when nothing else exists', () => {
    expect(detectMeetingLink({ location: 'https://acme.webex.com/meet/jane', description: 'Backup: https://zoom.us/j/9876543210' }).chosen?.platform).toBe('webex');
    expect(detectMeetingLink({ description: 'Agenda only', conference: [{ uri: 'https://teams.microsoft.com/meet/2847562190', passcode: 'Xy9Kq2' }] }).chosen?.url).toContain('p=Xy9Kq2');
  });

  it('reads passcodes from invite text in several formats', () => {
    expect(findPasscode('Meeting password: Abc123!')).toBe('Abc123!');
    expect(findPasscode('Passcode = 112233')).toBe('112233');
    expect(findPasscode('PIN: 4455#')).toBe('4455#');
    expect(findPasscode('No secrets here')).toBeNull();
  });

  it('adds a Teams passcode given separately in the invite to the short link', () => {
    const r = detectMeetingLink({ description: 'Join: https://teams.microsoft.com/meet/2847562190\nMeeting ID: 284 756 219 0\nPasscode: aB3cD4' });
    expect(r.chosen?.url).toBe('https://teams.microsoft.com/meet/2847562190?p=aB3cD4');
  });

  it('rejects non-meeting links with reasons and explains when nothing usable exists', () => {
    const r = detectMeetingLink({ description: 'Docs: https://docs.example.com/plan and https://zoom.us/s/81234567890' });
    expect(r.chosen).toBeNull();
    expect(r.rejected.length).toBe(2);
    expect(r.reason).toMatch(/supported meeting service|host start link/);
    expect(detectMeetingLink({ description: 'Coffee chat' }).reason).toMatch(/No meeting link/);
  });

  it('lets the user override the chosen link, but the allow-list still applies', () => {
    const base = { description: 'https://zoom.us/j/81234567890', conference: [{ uri: 'https://meet.google.com/abc-defg-hij' }] };
    expect(detectMeetingLink({ ...base, overrideUrl: 'https://meet.google.com/abc-defg-hij' }).chosen?.source).toBe('override');
    const bad = detectMeetingLink({ ...base, overrideUrl: 'https://evil.example.com/j/1' });
    expect(bad.chosen).toBeNull();
    expect(bad.reason).toMatch(/can't be used/);
  });

  it('treats the same meeting through different URL forms as one meeting key (APP02-F012)', () => {
    const a = classifyMeetingUrl('https://us02web.zoom.us/j/81234567890?pwd=abc');
    const b = classifyMeetingUrl('https://zoom.us/j/81234567890');
    expect(a.ok && b.ok && a.key === b.key).toBe(true);
  });
});
