import type { DailyNote } from '../types';
import { addDays, daysBetween } from './date';

/** Adet günü işaretli notlardan her dönemin ilk günü (sıralı) */
export function periodStarts(notes: DailyNote[]): string[] {
  const days = new Set(notes.filter((n) => n.period).map((n) => n.date));
  return [...days].filter((d) => !days.has(addDays(d, -1))).sort();
}

export interface CycleStats {
  lastStart: string | null;
  /** Son başlangıçtan bugüne gün (başlangıç günü = 1. gün) */
  dayOfCycle: number | null;
  /** Son en fazla 3 döngünün ortalama uzunluğu */
  avgLength: number | null;
  lengths: number[];
}

export function cycleStats(notes: DailyNote[], today: string): CycleStats {
  const starts = periodStarts(notes);
  const lengths = starts.slice(1).map((s, i) => daysBetween(starts[i], s));
  const recent = lengths.slice(-3);
  const lastStart = starts.at(-1) ?? null;
  return {
    lastStart,
    dayOfCycle: lastStart ? daysBetween(lastStart, today) + 1 : null,
    avgLength: recent.length ? Math.round(recent.reduce((a, b) => a + b, 0) / recent.length) : null,
    lengths,
  };
}
