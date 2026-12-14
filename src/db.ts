import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import type { Food, FoodLog, Measurement, MetaEntry, Profile, WaterLog, WeightEntry } from './types';
import { SEED_FOODS, SEED_VERSION } from './data/foods';

class AppDB extends Dexie {
  profile!: Table<Profile, number>;
  foods!: Table<Food, number>;
  foodLogs!: Table<FoodLog, number>;
  waterLogs!: Table<WaterLog, number>;
  weights!: Table<WeightEntry, string>;
  measurements!: Table<Measurement, [string, string]>;
  meta!: Table<MetaEntry, string>;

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
  }
}

export const db = new AppDB();

/** Hazır yemek listesini ekler; yeni sürümde yalnızca eksik olanları ekler, kullanıcının düzenlediklerine dokunmaz. */
export async function ensureSeed(): Promise<void> {
  const meta = await db.meta.get('seedVersion');
  if (((meta?.value as number) ?? 0) >= SEED_VERSION) return;
  await db.transaction('rw', db.foods, db.meta, async () => {
    const existing = new Set((await db.foods.toArray()).map((f) => f.name));
    await db.foods.bulkAdd(SEED_FOODS.filter((f) => !existing.has(f.name)));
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
