import { MOOD_META, type MoodType } from '@/lib/types';

export function MoodBadge({ mood }: { mood: MoodType }) {
  const meta = MOOD_META[mood];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${meta.badgeClass}`}
    >
      <span aria-hidden="true">{meta.emoji}</span>
      {meta.label}
    </span>
  );
}
