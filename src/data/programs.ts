import type { Person } from '../types';

/**
 * Uygulamayla birlikte gelen programlar (docs/program-prompt.md çıktısının JSON metni).
 * DİKKAT: Repo herkese açık; buraya konan sağlık bilgisi internette görünür.
 * Tercih edilen yol: programı uygulamada Program ekranından yapıştırmak (sadece telefonda kalır).
 */
export const BUNDLED_PROGRAMS: Partial<Record<Person, string>> = {};
