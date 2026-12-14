import type { DailyNote, WeightEntry } from '../types';
import { addDays, daysBetween } from './date';
import { round1 } from './calc';
import { weekStart } from './exercise';

/** Özet ve doktor raporu için ham veri (tarih aralığına göre süzülür). */
export interface PeriodData {
  foodLogs: { date: string; kcal: number; proteinG: number }[];
  waterLogs: { date: string; ml: number }[];
  exercises: { date: string; minutes: number }[];
  weights: WeightEntry[];
  notes: DailyNote[];
}

export interface PeriodSummary {
  days: number;
  /** Yemek kaydı olan gün sayısı; ortalamalar sadece bu günlerden */
  loggedDays: number;
  avgKcal: number | null;
  avgProteinG: number | null;
  /** Su kaydı olan günlerin ortalaması */
  avgWaterMl: number | null;
  waterGoalDays: number;
  exerciseMin: number;
  exerciseSessions: number;
  weightStart: number | null;
  weightEnd: number | null;
  /** Aralıktaki ilk ve son tartının farkı (en az 2 tartı) */
  weightChange: number | null;
  avgEnergy: number | null;
}

const inRange = (d: string, from: string, to: string) => d >= from && d <= to;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function dailySums<T extends { date: string }>(rows: T[], val: (r: T) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.date, (m.get(r.date) ?? 0) + val(r));
  return m;
}

export function periodSummary(d: PeriodData, from: string, to: string, waterTargetMl: number): PeriodSummary {
  const food = d.foodLogs.filter((l) => inRange(l.date, from, to));
  const kcal = dailySums(food, (l) => l.kcal);
  const protein = dailySums(food, (l) => l.proteinG);
  const water = dailySums(
    d.waterLogs.filter((l) => inRange(l.date, from, to)),
    (l) => l.ml,
  );
  const ex = d.exercises.filter((e) => inRange(e.date, from, to));
  const w = d.weights.filter((e) => inRange(e.date, from, to)).sort((a, b) => a.date.localeCompare(b.date));
  const energy = d.notes.filter((n) => inRange(n.date, from, to) && n.energy).map((n) => n.energy!);

  const avgK = mean([...kcal.values()]);
  const avgP = mean([...protein.values()]);
  const avgW = mean([...water.values()]);
  const avgE = mean(energy);
  return {
    days: daysBetween(from, to) + 1,
    loggedDays: kcal.size,
    avgKcal: avgK === null ? null : Math.round(avgK),
    avgProteinG: avgP === null ? null : round1(avgP),
    avgWaterMl: avgW === null ? null : Math.round(avgW),
    waterGoalDays: [...water.values()].filter((ml) => ml >= waterTargetMl).length,
    exerciseMin: ex.reduce((s, e) => s + e.minutes, 0),
    exerciseSessions: ex.length,
    weightStart: w[0]?.kg ?? null,
    weightEnd: w.at(-1)?.kg ?? null,
    weightChange: w.length >= 2 ? round1(w.at(-1)!.kg - w[0].kg) : null,
    avgEnergy: avgE === null ? null : round1(avgE),
  };
}

/** Son 7 gün ve önceki 7 gün (bugün dahil). */
export function lastTwoWeeks(d: PeriodData, today: string, waterTargetMl: number) {
  return {
    current: periodSummary(d, addDays(today, -6), today, waterTargetMl),
    previous: periodSummary(d, addDays(today, -13), addDays(today, -7), waterTargetMl),
  };
}

/** Pazartesi başlangıçlı haftalara göre tartı ortalamaları (rapordaki tablo). */
export function weeklyWeights(weights: WeightEntry[], from: string, to: string): { week: string; avg: number; n: number }[] {
  const m = new Map<string, number[]>();
  for (const w of weights) {
    if (!inRange(w.date, from, to)) continue;
    const k = weekStart(w.date);
    m.set(k, [...(m.get(k) ?? []), w.kg]);
  }
  return [...m]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, xs]) => ({ week, avg: round1(mean(xs)!), n: xs.length }));
}

export interface SymptomSummary {
  periodDays: number;
  avgAcne: number | null;
  avgHair: number | null;
  sickDays: number;
}

export function symptomSummary(notes: DailyNote[], from: string, to: string): SymptomSummary {
  const n = notes.filter((x) => inRange(x.date, from, to));
  const avg = (xs: number[]) => {
    const m = mean(xs);
    return m === null ? null : round1(m);
  };
  return {
    periodDays: n.filter((x) => x.period).length,
    avgAcne: avg(n.filter((x) => x.acne).map((x) => x.acne!)),
    avgHair: avg(n.filter((x) => x.hair).map((x) => x.hair!)),
    sickDays: n.filter((x) => x.sickAt?.length).length,
  };
}
