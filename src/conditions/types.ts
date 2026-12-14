import type { DailyNote, LabResult, Med, MedLog, Profile } from '../types';

export type Level = 'info' | 'warn' | 'good';

export interface Warning {
  level: Level;
  text: string;
}

/** Bugün ekranındaki kart */
export interface Card {
  id: string;
  level: Level;
  title: string;
  text: string;
  /** Kapatılabilir kartlar bir kez kapatılınca bir daha gösterilmez */
  dismissible?: boolean;
  /** Geri sayım (ISO); geçince kart gizlenir */
  until?: string;
  /** İlgili ekran, ör. '/saglik' */
  link?: string;
}

/** Kuralların okuduğu anlık durum. Ekranlar doldurur, kurallar saf fonksiyondur. */
export interface RuleCtx {
  profile: Profile;
  now: Date;
  today: string;
  /** Aktif ilaçlar */
  meds: Med[];
  /** Bugünün ilaç kayıtları */
  medLogs: MedLog[];
  /** Dünün ilaç kayıtları (unutulan hap kontrolü için) */
  yesterdayLogs?: MedLog[];
  /** Tarihe göre sıralı */
  labs: LabResult[];
  currentKg: number;
  /** Son günlerin notları, tarihe göre sıralı */
  notes: DailyNote[];
}

export interface FoodInfo {
  name: string;
  tags: string[];
  kcal100?: number;
  protein100?: number;
}

export interface ConditionProfile {
  id: string;
  name: string;
  /** Yemek kaydı öncesi kontrol (sadece bugün için) */
  onFoodLog?(ctx: RuleCtx, food: FoodInfo): Warning[];
  /** İlaç/takviye "Aldım" öncesi kontrol */
  onMedLog?(ctx: RuleCtx, med: Med): Warning[];
  dashboardCards?(ctx: RuleCtx): Card[];
}
