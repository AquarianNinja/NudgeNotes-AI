/**
 * Speaker tokens in AI-written text (APP01-F017.1/F017.2). Stored notes/MindNote/report prose refers to
 * speakers as `{{speaker:<stableSpeakerId>}}`; labels are resolved at render time for the audience
 * (owner sees owner-only contact labels; recipients see auto labels), so renames apply instantly and
 * never change facts. Pure functions — safe on server and client.
 */
export const SPEAKER_TOKEN_RE = /\{\{speaker:([A-Za-z0-9-]{1,64})\}\}/g;

export function speakerToken(speakerId: string) {
  return `{{speaker:${speakerId}}}`;
}

export function resolveSpeakerTokens(text: string, labelFor: (speakerId: string) => string | undefined, fallback = 'Unknown speaker'): string {
  return text.replace(SPEAKER_TOKEN_RE, (_m, id: string) => labelFor(id) ?? fallback);
}

export function labelsFrom(map: Record<string, { label: string }> | Map<string, { label: string }>) {
  if (map instanceof Map) return (id: string) => map.get(id)?.label;
  return (id: string) => map[id]?.label;
}

/** Replace S-keys the model uses ("{{S2}}") with stable-id tokens; unknown keys become a neutral phrase. */
export function modelKeysToTokens(text: string, keyToId: Map<string, string>): string {
  return text.replace(/\{\{\s*(S\d{1,3})\s*\}\}/g, (_m, key: string) => {
    const id = keyToId.get(key);
    return id ? speakerToken(id) : 'a speaker';
  });
}
