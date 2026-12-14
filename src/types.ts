export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Targets {
  kcal: number;
  proteinG: number;
  waterMl: number;
}

export type Person = 'yavuz' | 'kardelen';

export interface Profile {
  id: 1;
  /** Hangi kişinin telefonu; programı ve varsayılanları belirler */
  person?: Person;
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
  /** Hipotiroid: tiroid ilacından sonra kahvaltı için beklenecek dakika (varsayılan 30) */
  breakfastWaitMin?: number;
  /** Sonraki tahlil tarihi (YYYY-MM-DD); boşsa son TSH + 6 ay */
  nextLabDate?: string;
  /** Egzersizde yakılan kaloriyi günlük hedefe ekle (varsayılan: hayır) */
  exerciseAddBack?: boolean;
  /** PMOS: sigara kullanıyor (kombine hap pıhtı uyarısı için) */
  smoker?: boolean;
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

/** İlaç/takviye etiketleri; hastalık kuralları bunlara bakar */
export type MedTag = 'levotiroksin' | 'kalsiyum' | 'demir' | 'magnezyum' | 'antasit' | 'biotin' | 'kombine-hap' | 'inositol';
export type MedTiming = 'empty' | 'food' | 'any';

/** Her gün ya da döngüsel (ör. 21 gün hap + 7 gün ara) */
export type MedSchedule = { kind: 'daily' } | { kind: 'cycle'; onDays: number; offDays: number; startDate: string };

export interface Med {
  id?: number;
  name: string;
  dose: string;
  /** 'HH:MM' saatleri, sıralı */
  times: string[];
  timing: MedTiming;
  tags: MedTag[];
  /** Kalan adet; boşsa takip edilmez */
  stock?: number;
  schedule: MedSchedule;
  active: 0 | 1;
  createdAt: string;
}

export type DoseStatus = 'taken' | 'skipped' | 'snoozed';

export interface MedLog {
  id?: number;
  medId: number;
  date: string;
  /** Planlanan saat 'HH:MM' */
  slot: string;
  status: DoseStatus;
  /** Kaydın gerçek zamanı (ISO) */
  at: string;
  /** Ertelendiyse hatırlatma zamanı (ISO) */
  snoozeUntil?: string;
}

export interface LabResult {
  id?: number;
  date: string;
  test: string;
  value: number;
  unit: string;
}

export interface DailyNote {
  date: string;
  /** 1–5 */
  energy?: number;
  note?: string;
  /** PMOS: adet günü */
  period?: boolean;
  /** PMOS: sivilce 1–5 */
  acne?: number;
  /** PMOS: kıllanma 1–5 */
  hair?: number;
  /** Kusma/ishal zamanları (ISO); hap emilimi uyarısı için */
  sickAt?: string[];
}

/** Ayrı oturumda Claude'a ürettirilen diyet + spor programı (docs/program-prompt.md formatı) */
export interface ProgramDay {
  day: 'Pazartesi' | 'Salı' | 'Çarşamba' | 'Perşembe' | 'Cuma' | 'Cumartesi' | 'Pazar';
  title: string;
  items: { name: string; detail: string }[];
}

export interface Program {
  version: 1;
  person: Person;
  createdAt: string;
  summary: string;
  targets?: Partial<Targets>;
  diet: {
    principles: string[];
    meals: { meal: Meal; options: string[] }[];
    avoid: string[];
    notes: string[];
  };
  exercise: { week: ProgramDay[]; notes: string[] };
  warnings: string[];
}

export type ExerciseKind = 'cardio' | 'strength' | 'flex' | 'sport' | 'other';

export interface ExerciseLog {
  id?: number;
  date: string;
  /** Kaydın zamanı (ISO) */
  time: string;
  /** ACTIVITIES id'si; 'custom' = elle girilen */
  activityId: string;
  name: string;
  kind: ExerciseKind;
  minutes: number;
  met: number;
  /** Hesapta kullanılan kilo */
  kg: number;
  kcal: number;
  note?: string;
}
