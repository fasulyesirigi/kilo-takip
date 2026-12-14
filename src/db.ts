import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import type {
  DailyNote,
  DoseStatus,
  ExerciseLog,
  Food,
  FoodLog,
  LabResult,
  Measurement,
  Med,
  MedLog,
  MetaEntry,
  Person,
  Profile,
  Program,
  WaterLog,
  WeightEntry,
} from './types';
import { SEED_FOODS, SEED_VERSION } from './data/foods';
import { BUNDLED_PROGRAMS } from './data/programs';
import { parseProgram } from './lib/program';

class AppDB extends Dexie {
  profile!: Table<Profile, number>;
  foods!: Table<Food, number>;
  foodLogs!: Table<FoodLog, number>;
  waterLogs!: Table<WaterLog, number>;
  weights!: Table<WeightEntry, string>;
  measurements!: Table<Measurement, [string, string]>;
  meta!: Table<MetaEntry, string>;
  meds!: Table<Med, number>;
  medLogs!: Table<MedLog, number>;
  labs!: Table<LabResult, number>;
  dailyNotes!: Table<DailyNote, string>;
  exercises!: Table<ExerciseLog, number>;

  constructor() {
    super('kilo-takip');
    this.version(1).stores({
      profile: 'id',
      foods: '++id, name, category, favorite, custom',
      foodLogs: '++id, date, meal, foodId, time',
      waterLogs: '++id, date',
      weights: 'date',
      measurements: '[date+kind], date, kind',
      meta: 'key',
    });
    // Faz 2: ilaçlar, tahliller, günlük not. Eski sürümü silme: telefonlardaki veri korunur.
    this.version(2).stores({
      meds: '++id, active',
      medLogs: '++id, date, medId, [medId+date+slot]',
      labs: '++id, date, test',
      dailyNotes: 'date',
    });
    // Faz 3: egzersiz kaydı
    this.version(3).stores({
      exercises: '++id, date',
    });
  }
}

export const db = new AppDB();

/** Hazır yemek listesini ekler; yeni sürümde yalnızca eksik olanları ekler, kullanıcının düzenlediklerine dokunmaz. */
export async function ensureSeed(): Promise<void> {
  const meta = await db.meta.get('seedVersion');
  if (((meta?.value as number) ?? 0) >= SEED_VERSION) return;
  await db.transaction('rw', db.foods, db.meta, async () => {
    const all = await db.foods.toArray();
    const existing = new Set(all.map((f) => f.name));
    await db.foods.bulkAdd(SEED_FOODS.filter((f) => !existing.has(f.name)));
    // Hazır yemeklere yeni etiketleri ekle (sadece birleştirir; kullanıcının değerlerine dokunmaz)
    const seedTags = new Map(SEED_FOODS.map((f) => [f.name, f.tags]));
    for (const f of all) {
      const add = (!f.custom && seedTags.get(f.name)?.filter((t) => !f.tags.includes(t))) || [];
      if (add.length && f.id) await db.foods.update(f.id, { tags: [...f.tags, ...add] });
    }
    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}

export async function getProfile(): Promise<Profile | null> {
  return (await db.profile.get(1)) ?? null;
}

export async function latestWeight(): Promise<WeightEntry | null> {
  return (await db.weights.orderBy('date').last()) ?? null;
}

/** Dexie liveQuery'yi Preact hook'una bağlar; veri değişince bileşen yeniden çizilir. */
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

/** Bir dozun durumunu kaydeder (aynı gün+saat için tek kayıt). Stok takibi varsa alındı/geri alındıkça günceller. */
export async function setDoseStatus(med: Med, date: string, slot: string, status: DoseStatus | null, now = new Date()) {
  await db.transaction('rw', db.medLogs, db.meds, async () => {
    const existing = await db.medLogs.where('[medId+date+slot]').equals([med.id!, date, slot]).first();
    const wasTaken = existing?.status === 'taken';
    if (status === null) {
      if (existing?.id) await db.medLogs.delete(existing.id);
    } else {
      const log: MedLog = { medId: med.id!, date, slot, status, at: now.toISOString() };
      if (status === 'snoozed') log.snoozeUntil = new Date(now.getTime() + 30 * 60_000).toISOString();
      if (existing?.id) await db.medLogs.put({ ...log, id: existing.id });
      else await db.medLogs.add(log);
    }
    const isTaken = status === 'taken';
    if (wasTaken !== isTaken) {
      const fresh = await db.meds.get(med.id!);
      if (fresh?.stock != null) await db.meds.update(med.id!, { stock: Math.max(0, fresh.stock + (isTaken ? -1 : 1)) });
    }
  });
}

/** Programı yükler: telefona yapıştırılan program, yoksa uygulamayla gelen. Kişi eşleşmezse null. */
export async function getProgram(person: Person | undefined): Promise<Program | null> {
  if (!person) return null;
  const saved = (await db.meta.get('program'))?.value as Program | undefined;
  if (saved?.person === person) return saved;
  const text = BUNDLED_PROGRAMS[person];
  if (!text) return null;
  try {
    return parseProgram(text);
  } catch (e) {
    console.error('Gömülü program okunamadı', e);
    return null;
  }
}

export async function getDismissed(): Promise<string[]> {
  return ((await db.meta.get('dismissedCards'))?.value as string[]) ?? [];
}

export async function dismissCard(id: string) {
  const list = await getDismissed();
  if (!list.includes(id)) await db.meta.put({ key: 'dismissedCards', value: [...list, id] });
}
