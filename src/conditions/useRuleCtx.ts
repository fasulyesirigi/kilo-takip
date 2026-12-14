import { useEffect, useState } from 'preact/hooks';
import { db, useLive } from '../db';
import { addDays, todayStr } from '../lib/date';
import type { Profile } from '../types';
import type { RuleCtx } from './types';

/** Dakikada bir yenilenen saat (sayaçlar ve geciken doz kartı için) */
export function useNow(ms = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Kuralların ihtiyaç duyduğu veriyi DB'den canlı okur. Veri yüklenene kadar null. */
export function useRuleCtx(profile: Profile): RuleCtx | null {
  const now = useNow();
  const today = todayStr();
  const meds = useLive(() => db.meds.where('active').equals(1).toArray(), []);
  const medLogs = useLive(() => db.medLogs.where('date').equals(today).toArray(), [today]);
  const yesterdayLogs = useLive(() => db.medLogs.where('date').equals(addDays(today, -1)).toArray(), [today]);
  const labs = useLive(() => db.labs.orderBy('date').toArray(), []);
  const latest = useLive(() => db.weights.orderBy('date').last(), []);
  const notes = useLive(() => db.dailyNotes.where('date').aboveOrEqual(addDays(today, -13)).sortBy('date'), [today]);
  if (!meds || !medLogs || !yesterdayLogs || !labs || !notes) return null;
  return { profile, now, today, meds, medLogs, yesterdayLogs, labs, notes, currentKg: latest?.kg ?? profile.startWeightKg };
}
