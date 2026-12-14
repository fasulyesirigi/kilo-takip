import type { WeightEntry } from '../types';
import { addDays } from './date';
import { movingAverage, streak } from './calc';

/** Kümede geçmişteki en uzun ardışık gün serisi. */
export function bestStreak(dates: Set<string>): number {
  let best = 0;
  for (const d of dates) {
    if (dates.has(addDays(d, -1))) continue; // serinin başı değil
    let n = 0;
    let x = d;
    while (dates.has(x)) {
      n++;
      x = addDays(x, 1);
    }
    best = Math.max(best, n);
  }
  return best;
}

/** Günlük su toplamı hedefe ulaşan tarihler. */
export function waterGoalDates(logs: { date: string; ml: number }[], targetMl: number): Set<string> {
  const sums = new Map<string, number>();
  for (const l of logs) sums.set(l.date, (sums.get(l.date) ?? 0) + l.ml);
  return new Set([...sums].filter(([, ml]) => ml >= targetMl).map(([d]) => d));
}

export interface BadgeInput {
  foodDates: Set<string>;
  waterDates: Set<string>;
  exerciseCount: number;
  weights: WeightEntry[];
  startKg: number;
  goalKg: number;
}

export interface Badge {
  id: string;
  icon: string;
  title: string;
  desc: string;
  earned: boolean;
  /** Kazanılmadıysa ilerleme 0–1 */
  progress: number;
}

export interface StreakInfo {
  food: number;
  water: number;
}

export function currentStreaks(i: Pick<BadgeInput, 'foodDates' | 'waterDates'>, today: string): StreakInfo {
  return { food: streak(i.foodDates, today), water: streak(i.waterDates, today) };
}

/**
 * Rozetler geçmişten hesaplanır (DB'de saklanmaz): seri kırılsa da en iyi seri
 * kaydedildiği için kazanılan rozet kaybolmaz. Kilo rozetleri 7 günlük ortalamanın
 * en düşük değerine bakar (tek tartıdaki su oynaması rozet vermesin).
 */
export function computeBadges(i: BadgeInput): Badge[] {
  const foodBest = bestStreak(i.foodDates);
  const waterBest = bestStreak(i.waterDates);
  const avg = movingAverage(i.weights);
  const minAvg = avg.length ? Math.min(...avg.map((a) => a.avg)) : i.startKg;
  const lost = Math.max(0, i.startKg - minAvg);
  const toGoal = i.startKg - i.goalKg;

  const b = (id: string, icon: string, title: string, desc: string, value: number, need: number): Badge => ({
    id,
    icon,
    title,
    desc,
    earned: need > 0 && value >= need,
    progress: need > 0 ? Math.min(1, value / need) : 0,
  });

  const list = [
    b('log-1', '🍽️', 'İlk kayıt', 'İlk yemeğini kaydet', i.foodDates.size, 1),
    b('log-7', '🔥', '1 hafta', '7 gün üst üste yemek kaydı', foodBest, 7),
    b('log-30', '🏅', '1 ay', '30 gün üst üste yemek kaydı', foodBest, 30),
    b('log-100', '🏆', '100 gün', '100 gün üst üste yemek kaydı', foodBest, 100),
    b('water-7', '💧', 'Su ustası', '7 gün üst üste su hedefi', waterBest, 7),
    b('ex-1', '👟', 'İlk adım', 'İlk egzersizini kaydet', i.exerciseCount, 1),
    b('ex-10', '💪', 'Düzenli', '10 egzersiz kaydı', i.exerciseCount, 10),
    b('ex-50', '🥇', 'Sporcu', '50 egzersiz kaydı', i.exerciseCount, 50),
    b('kg-1', '⬇️', 'İlk kilo', 'İlk 1 kg (7 gün ort.)', lost, 1),
    b('kg-5p', '⭐', '%5', 'Başlangıç kilonun %5\'i', lost, i.startKg * 0.05),
    b('kg-10p', '🌟', '%10', 'Başlangıç kilonun %10\'u', lost, i.startKg * 0.1),
  ];
  if (toGoal > 0) list.push(b('goal', '🎯', 'Hedef', 'Hedef kilona ulaş', lost, toGoal));
  return list;
}
