/**
 * Speaker colour slots (speakers.color_index 0..7) mapped to theme tokens — never hex — so labels keep
 * AA contrast in light and dark themes (text stays `text-fg` on the soft token backgrounds).
 */
const SLOTS = ['bg-sky', 'bg-mint', 'bg-lavender', 'bg-sand', 'bg-rose', 'bg-accent-soft', 'bg-warning-soft', 'bg-purple-soft'] as const;

export function speakerClass(colorIndex: number | null | undefined) {
  const i = Math.abs(colorIndex ?? 0) % SLOTS.length;
  return `${SLOTS[i]} text-fg`;
}
