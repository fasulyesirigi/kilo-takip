import type { ActivityLevel, Food, Profile, Sex, Targets, WeightEntry } from '../types';
import { addDays } from './date';

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  sedentary: 'Hareketsiz (masa başı, spor yok)',
  light: 'Az hareketli (haftada 1–3 gün hafif spor)',
  moderate: 'Orta (haftada 3–5 gün spor)',
  active: 'Çok hareketli (haftada 6–7 gün spor)',
};

/** Genel öneri: bu değerlerin altına doktor kontrolü olmadan inilmemeli. */
export const KCAL_FLOOR: Record<Sex, number> = { male: 1500, female: 1200 };
export const DAILY_DEFICIT = 500; // ≈ 0.5 kg/hafta
export const PROTEIN_PER_KG = 1.2;
export const WATER_ML_PER_KG = 30;

const roundTo = (v: number, step: number) => Math.round(v / step) * step;
export const round1 = (v: number) => Math.round(v * 10) / 10;

export function ageFrom(birthYear: number, now = new Date()): number {
  return now.getFullYear() - birthYear;
}

/** Mifflin-St Jeor */
export function bmr(sex: Sex, kg: number, cm: number, age: number): number {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
}

export function computeBaseTargets(p: Profile, currentKg: number, now = new Date()): Targets {
  const tdee = bmr(p.sex, currentKg, p.heightCm, ageFrom(p.birthYear, now)) * ACTIVITY_FACTORS[p.activity];
  return {
    kcal: Math.max(KCAL_FLOOR[p.sex], roundTo(tdee - DAILY_DEFICIT, 10)),
    proteinG: Math.round(PROTEIN_PER_KG * p.goalWeightKg),
    waterMl: roundTo(WATER_ML_PER_KG * currentKg, 50),
  };
}

export function computeTargets(p: Profile, currentKg: number, now = new Date()): Targets {
  const base = computeBaseTargets(p, currentKg, now);
  const o = p.targetsOverride ?? {};
  return {
    kcal: o.kcal || base.kcal,
    proteinG: o.proteinG || base.proteinG,
    waterMl: o.waterMl || base.waterMl,
  };
}

export const GRAM_UNIT = { name: 'gram', grams: 1 };

export function portion(food: Food, unitName: string, qty: number) {
  const unit = food.units.find((u) => u.name === unitName) ?? GRAM_UNIT;
  const grams = round1(unit.grams * qty);
  return {
    grams,
    kcal: Math.round((food.kcal100 * grams) / 100),
    proteinG: round1((food.protein100 * grams) / 100),
  };
}

export function bmi(kg: number, cm: number): number {
  const m = cm / 100;
  return round1(kg / (m * m));
}

/** Her tartı için, kendisi dahil son `days` gündeki tartıların ortalaması. Girdi tarihe göre sıralı olmalı. */
export function movingAverage(entries: WeightEntry[], days = 7): { date: string; avg: number }[] {
  return entries.map((e, i) => {
    const from = addDays(e.date, -(days - 1));
    let sum = 0;
    let n = 0;
    for (let j = i; j >= 0 && entries[j].date >= from; j--) {
      sum += entries[j].kg;
      n++;
    }
    return { date: e.date, avg: round1(sum / n) };
  });
}

/** Bugün kayıt varsa bugünden, yoksa dünden geriye ardışık kayıtlı gün sayısı. */
export function streak(logDates: Set<string>, today: string): number {
  let d = logDates.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (logDates.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function goalProgress(startKg: number, currentKg: number, goalKg: number): number {
  if (startKg === goalKg) return 1;
  return Math.min(1, Math.max(0, (startKg - currentKg) / (startKg - goalKg)));
}

/** Türkçe karakterleri sadeleştirip küçük harfe çevirir (arama için). */
export function norm(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[âà]/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .trim();
}

export function searchFoods(foods: Food[], query: string, limit = 40): Food[] {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: { f: Food; s: number }[] = [];
  for (const f of foods) {
    const n = norm(f.name);
    if (!words.every((w) => n.includes(w))) continue;
    const s = (n.startsWith(q) ? 0 : n.split(/[\s(]/).some((p) => p.startsWith(words[0])) ? 1 : 2) - f.favorite * 0.5;
    scored.push({ f, s });
  }
  return scored
    .sort((a, b) => a.s - b.s || a.f.name.length - b.f.name.length)
    .slice(0, limit)
    .map((x) => x.f);
}
