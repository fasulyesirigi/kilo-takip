import type { Meal, Person, Program, ProgramDay, Targets } from '../types';
import { parseDateStr } from './date';

export const PERSONS: { id: Person; name: string; conditions: string[] }[] = [
  { id: 'yavuz', name: 'Yavuz', conditions: ['hypothyroid'] },
  { id: 'kardelen', name: 'Kardelen', conditions: ['pmos'] },
];

export const WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'] as const;
const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snack'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const strs = (v: unknown, field: string): string[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string')) throw new Error(`"${field}" metin listesi olmalı.`);
  return (v as string[]).map((s) => s.trim()).filter(Boolean);
};
const str = (v: unknown, field: string, required = true): string => {
  if (typeof v === 'string' && v.trim()) return v.trim();
  if (!required && v === undefined) return '';
  throw new Error(`"${field}" eksik.`);
};
const posNum = (v: unknown) => (typeof v === 'number' && v > 0 ? Math.round(v) : undefined);

/** Claude'un ürettiği JSON metnini doğrular. Kod bloğu (```json) içinde yapıştırılsa da kabul eder. Hata mesajı Türkçe. */
export function parseProgram(text: string): Program {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Metinde JSON bulunamadı. Çıktının tamamını kopyaladığından emin ol.');
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error('JSON okunamadı: metin eksik ya da bozuk kopyalanmış olabilir.');
  }
  if (!isObj(raw)) throw new Error('Program bir JSON nesnesi olmalı.');
  if (raw.version !== 1) throw new Error('"version": 1 olmalı.');
  const person = raw.person;
  if (person !== 'yavuz' && person !== 'kardelen') throw new Error('"person" "yavuz" ya da "kardelen" olmalı.');

  let targets: Partial<Targets> | undefined;
  if (raw.targets !== undefined) {
    if (!isObj(raw.targets)) throw new Error('"targets" nesne olmalı.');
    targets = {};
    const k = posNum(raw.targets.kcal), p = posNum(raw.targets.proteinG), w = posNum(raw.targets.waterMl);
    if (k) targets.kcal = k;
    if (p) targets.proteinG = p;
    if (w) targets.waterMl = w;
  }

  const diet = raw.diet;
  if (!isObj(diet)) throw new Error('"diet" eksik.');
  if (!Array.isArray(diet.meals)) throw new Error('"diet.meals" liste olmalı.');
  const meals = diet.meals.map((m, i) => {
    if (!isObj(m) || !MEALS.includes(m.meal as Meal)) throw new Error(`diet.meals[${i}].meal breakfast/lunch/dinner/snack olmalı.`);
    const options = strs(m.options, `diet.meals[${i}].options`);
    if (!options.length) throw new Error(`diet.meals[${i}].options boş.`);
    return { meal: m.meal as Meal, options };
  });

  const ex = raw.exercise;
  if (!isObj(ex)) throw new Error('"exercise" eksik.');
  if (!Array.isArray(ex.week)) throw new Error('"exercise.week" liste olmalı.');
  const week: ProgramDay[] = ex.week.map((d, i) => {
    if (!isObj(d) || !WEEKDAYS.includes(d.day as (typeof WEEKDAYS)[number])) {
      throw new Error(`exercise.week[${i}].day Türkçe gün adı olmalı (${WEEKDAYS.join(', ')}).`);
    }
    if (d.items !== undefined && !Array.isArray(d.items)) throw new Error(`exercise.week[${i}].items liste olmalı.`);
    const items = ((d.items as unknown[]) ?? []).map((it, j) => {
      if (!isObj(it)) throw new Error(`exercise.week[${i}].items[${j}] nesne olmalı.`);
      return { name: str(it.name, `exercise.week[${i}].items[${j}].name`), detail: str(it.detail, 'detail', false) };
    });
    return { day: d.day as ProgramDay['day'], title: str(d.title, `exercise.week[${i}].title`), items };
  });

  return {
    version: 1,
    person,
    createdAt: str(raw.createdAt, 'createdAt', false) || new Date().toISOString().slice(0, 10),
    summary: str(raw.summary, 'summary'),
    targets,
    diet: { principles: strs(diet.principles, 'diet.principles'), meals, avoid: strs(diet.avoid, 'diet.avoid'), notes: strs(diet.notes, 'diet.notes') },
    exercise: { week, notes: strs(ex.notes, 'exercise.notes') },
    warnings: strs(raw.warnings, 'warnings'),
  };
}

/** O günün antrenmanı (programda o gün yoksa null) */
export function workoutFor(program: Program, date: string): ProgramDay | null {
  const idx = (parseDateStr(date).getDay() + 6) % 7; // Pazartesi = 0
  return program.exercise.week.find((d) => d.day === WEEKDAYS[idx]) ?? null;
}
