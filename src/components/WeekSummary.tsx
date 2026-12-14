import { db, useLive } from '../db';
import type { Profile } from '../types';
import { computeTargets } from '../lib/calc';
import { addDays, todayStr } from '../lib/date';
import { lastTwoWeeks } from '../lib/report';

/** Önceki haftaya göre fark: "↑ 120" / "↓ 0,4"; değer yoksa boş */
function diff(cur: number | null, prev: number | null, digits = 0): string {
  if (cur === null || prev === null) return '';
  const d = cur - prev;
  const s = Math.abs(d).toFixed(digits).replace('.', ',');
  return d === 0 ? '=' : `${d > 0 ? '↑' : '↓'} ${s}`;
}

const fmt = (v: number | null, unit: string) => (v === null ? '—' : `${String(v).replace('.', ',')} ${unit}`);

export function WeekSummary({ profile, currentKg }: { profile: Profile; currentKg: number }) {
  const today = todayStr();
  const from = addDays(today, -13);
  const data = useLive(async () => {
    const [foodLogs, waterLogs, exercises, weights, notes] = await Promise.all([
      db.foodLogs.where('date').aboveOrEqual(from).toArray(),
      db.waterLogs.where('date').aboveOrEqual(from).toArray(),
      db.exercises.where('date').aboveOrEqual(from).toArray(),
      db.weights.where('date').aboveOrEqual(from).toArray(),
      db.dailyNotes.where('date').aboveOrEqual(from).toArray(),
    ]);
    return { foodLogs, waterLogs, exercises, weights, notes };
  }, [from]);
  if (!data) return null;

  const t = computeTargets(profile, currentKg);
  const { current: c, previous: p } = lastTwoWeeks(data, today, t.waterMl);
  const rows: [string, string, string][] = [
    ['Kayıt yapılan gün', `${c.loggedDays} / 7`, diff(c.loggedDays, p.loggedDays)],
    ['Ort. kalori', fmt(c.avgKcal, `/ ${t.kcal} kcal`), diff(c.avgKcal, p.avgKcal)],
    ['Ort. protein', fmt(c.avgProteinG, `/ ${t.proteinG} g`), diff(c.avgProteinG, p.avgProteinG, 1)],
    ['Su hedefi tutan gün', `${c.waterGoalDays} / 7`, diff(c.waterGoalDays, p.waterGoalDays)],
    ['Egzersiz', `${c.exerciseMin} dk`, diff(c.exerciseMin, p.exerciseMin)],
    ['Tartı değişimi', c.weightChange !== null && c.weightChange > 0 ? `+${fmt(c.weightChange, 'kg')}` : fmt(c.weightChange, 'kg'), ''],
  ];
  if (c.avgEnergy !== null) rows.push(['Ort. enerji', `${String(c.avgEnergy).replace('.', ',')} / 5`, diff(c.avgEnergy, p.avgEnergy, 1)]);

  return (
    <section class="card">
      <div class="meal-head">
        <h3>Son 7 gün</h3>
        <span class="muted tiny">önceki haftaya göre</span>
      </div>
      {rows.map(([label, value, d]) => (
        <div class="log-row" key={label}>
          <span>{label}</span>
          <span>
            {value} <span class="muted tiny">{d}</span>
          </span>
        </div>
      ))}
    </section>
  );
}
