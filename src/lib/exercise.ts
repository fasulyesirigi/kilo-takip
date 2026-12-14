import type { ExerciseKind, ExerciseLog } from '../types';
import { addDays, parseDateStr } from './date';
import { norm } from './calc';

export interface Activity {
  id: string;
  name: string;
  /** Yaklaşık MET (Compendium of Physical Activities genel değerleri) */
  met: number;
  kind: ExerciseKind;
  /** Programdaki adı eşleştirmek için anahtar kelimeler (normalize edilmiş) */
  keys: string[];
}

/** Değerler yaklaşıktır; kişiden kişiye değişir. Kullanıcı MET'i elle değiştirebilir. */
export const ACTIVITIES: Activity[] = [
  { id: 'walk-slow', name: 'Yürüyüş (yavaş, ~3 km/s)', met: 2.8, kind: 'cardio', keys: ['yavas yuruyus', 'hafif yuruyus'] },
  { id: 'walk', name: 'Yürüyüş (normal, ~5 km/s)', met: 3.5, kind: 'cardio', keys: ['yuruyus', 'yurume'] },
  { id: 'walk-brisk', name: 'Tempolu yürüyüş (~6 km/s)', met: 5.0, kind: 'cardio', keys: ['tempolu yuruyus', 'hizli yuruyus', 'tempolu'] },
  { id: 'walk-incline', name: 'Eğimli yürüyüş / koşu bandı', met: 6.0, kind: 'cardio', keys: ['egim', 'rampa', 'kosu bandi'] },
  { id: 'jog', name: 'Hafif koşu (~8 km/s)', met: 8.3, kind: 'cardio', keys: ['jog', 'hafif kosu'] },
  { id: 'run', name: 'Koşu (~10 km/s)', met: 9.8, kind: 'cardio', keys: ['kosu'] },
  { id: 'bike-easy', name: 'Bisiklet (rahat)', met: 4.0, kind: 'cardio', keys: ['bisiklet'] },
  { id: 'bike', name: 'Bisiklet / kondisyon bisikleti (orta)', met: 6.8, kind: 'cardio', keys: ['kondisyon bisikleti', 'sabit bisiklet', 'spinning'] },
  { id: 'elliptical', name: 'Eliptik', met: 5.0, kind: 'cardio', keys: ['eliptik'] },
  { id: 'stairs', name: 'Merdiven çıkma', met: 4.0, kind: 'cardio', keys: ['merdiven', 'step'] },
  { id: 'swim', name: 'Yüzme (rahat)', met: 6.0, kind: 'cardio', keys: ['yuzme', 'havuz'] },
  { id: 'rope', name: 'İp atlama', met: 11.8, kind: 'cardio', keys: ['ip atlama'] },
  { id: 'dance', name: 'Dans / aerobik', met: 7.3, kind: 'cardio', keys: ['dans', 'aerobik', 'zumba'] },
  { id: 'hiit', name: 'HIIT / devre antrenmanı', met: 8.0, kind: 'cardio', keys: ['hiit', 'devre', 'circuit', 'tabata'] },
  { id: 'weights', name: 'Ağırlık / direnç (orta)', met: 3.5, kind: 'strength', keys: ['agirlik', 'direnc', 'dumbbell', 'dambil', 'squat', 'lunge', 'kurek', 'press', 'bant'] },
  { id: 'weights-hard', name: 'Ağırlık (yoğun)', met: 6.0, kind: 'strength', keys: ['yogun agirlik', 'agir agirlik'] },
  { id: 'bodyweight', name: 'Vücut ağırlığı (şınav, mekik, plank)', met: 3.8, kind: 'strength', keys: ['sinav', 'mekik', 'plank', 'kalistenik', 'core', 'karin'] },
  { id: 'pilates', name: 'Pilates', met: 3.0, kind: 'flex', keys: ['pilates'] },
  { id: 'yoga', name: 'Yoga', met: 2.5, kind: 'flex', keys: ['yoga'] },
  { id: 'stretch', name: 'Esneme / mobilite', met: 2.3, kind: 'flex', keys: ['esneme', 'mobilite', 'isinma', 'soguma', 'stretch'] },
  { id: 'football', name: 'Futbol / halı saha', met: 7.0, kind: 'sport', keys: ['futbol', 'hali saha'] },
  { id: 'basketball', name: 'Basketbol', met: 6.5, kind: 'sport', keys: ['basketbol'] },
  { id: 'tennis', name: 'Tenis', met: 7.3, kind: 'sport', keys: ['tenis'] },
  { id: 'tabletennis', name: 'Masa tenisi', met: 4.0, kind: 'sport', keys: ['masa tenisi'] },
  { id: 'housework', name: 'Ev işi (temizlik)', met: 3.3, kind: 'other', keys: ['temizlik', 'ev isi'] },
];

export const KIND_LABEL: Record<ExerciseKind, string> = {
  cardio: 'Kardiyo',
  strength: 'Direnç',
  flex: 'Esneklik',
  sport: 'Spor',
  other: 'Diğer',
};

/** Genel öneri (DSÖ): haftada en az 150 dk orta yoğunlukta aerobik + 2 gün direnç */
export const WEEKLY_GOAL = { minutes: 150, strengthDays: 2 };

export function activityById(id: string): Activity | undefined {
  return ACTIVITIES.find((a) => a.id === id);
}

/** kcal = MET × kg × saat */
export function exerciseKcal(met: number, kg: number, minutes: number): number {
  if (met <= 0 || kg <= 0 || minutes <= 0) return 0;
  return Math.round((met * kg * minutes) / 60);
}

/** Programdaki madde adını en uygun aktiviteyle eşleştirir (en uzun anahtar kazanır). */
export function matchActivity(text: string): Activity | null {
  const t = norm(text);
  let best: Activity | null = null;
  let bestLen = 0;
  for (const a of ACTIVITIES) {
    for (const k of a.keys) {
      if (k.length > bestLen && t.includes(k)) {
        best = a;
        bestLen = k.length;
      }
    }
  }
  return best;
}

/** "30 dk", "20-30 dakika", "1 saat", "45'" gibi metinlerden dakika çıkarır (aralıkta alt sınır). */
export function parseMinutes(text: string): number | null {
  const t = norm(text);
  const h = t.match(/(\d+(?:[.,]\d+)?)\s*(saat|sa\b)/);
  if (h) return Math.round(Number(h[1].replace(',', '.')) * 60);
  const m = t.match(/(\d+)(?:\s*[-–]\s*\d+)?\s*(dk|dakika|min|')/);
  return m ? Number(m[1]) : null;
}

/** Tarihin haftasının pazartesisi */
export function weekStart(date: string): string {
  return addDays(date, -((parseDateStr(date).getDay() + 6) % 7));
}

export interface WeekSummary {
  start: string;
  minutes: number;
  /** Kardiyo + spor dakikası (150 dk hedefine sayılan) */
  aerobicMin: number;
  kcal: number;
  strengthDays: number;
  activeDays: number;
}

export function weekSummary(logs: ExerciseLog[], date: string): WeekSummary {
  const start = weekStart(date);
  const end = addDays(start, 6);
  const week = logs.filter((l) => l.date >= start && l.date <= end);
  return {
    start,
    minutes: week.reduce((s, l) => s + l.minutes, 0),
    aerobicMin: week.filter((l) => l.kind === 'cardio' || l.kind === 'sport').reduce((s, l) => s + l.minutes, 0),
    kcal: week.reduce((s, l) => s + l.kcal, 0),
    strengthDays: new Set(week.filter((l) => l.kind === 'strength').map((l) => l.date)).size,
    activeDays: new Set(week.map((l) => l.date)).size,
  };
}
