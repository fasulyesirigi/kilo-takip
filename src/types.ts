export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Targets {
  kcal: number;
  proteinG: number;
  waterMl: number;
}

export interface Profile {
  id: 1;
  name: string;
  sex: Sex;
  birthYear: number;
  heightCm: number;
  startWeightKg: number;
  goalWeightKg: number;
  activity: ActivityLevel;
  /** Hastalık profili id'leri, ör. 'hypothyroid' */
  conditions: string[];
  /** Doktor/diyetisyen değerleri; boşsa hesaplanan kullanılır */
  targetsOverride: Partial<Targets>;
  createdAt: string;
  lastBackupAt?: string;
}

export interface FoodUnit {
  name: string;
  grams: number;
}

export interface Food {
  id?: number;
  name: string;
  category: string;
  kcal100: number;
  protein100: number;
  /** İlk birim varsayılan birimdir */
  units: FoodUnit[];
  /** kafein, kalsiyum, soya, yuksek-lif, turpgil, tuzlu ... (hastalık kuralları kullanır) */
  tags: string[];
  favorite: 0 | 1;
  custom: 0 | 1;
}

export interface FoodLog {
  id?: number;
  date: string;
  time: string;
  meal: Meal;
  foodId: number;
  foodName: string;
  unitName: string;
  qty: number;
  grams: number;
  kcal: number;
  proteinG: number;
  tags: string[];
}

export interface WaterLog {
  id?: number;
  date: string;
  time: string;
  ml: number;
}

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface Measurement {
  date: string;
  kind: 'waist';
  cm: number;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}
