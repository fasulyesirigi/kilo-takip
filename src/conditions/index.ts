/**
 * Hastalık profilleri. Faz 2'de her profil kendi kurallarını (yemek/ilaç uyarıları,
 * Bugün kartları, tahlil hatırlatmaları, egzersiz planı) bu arayüz üzerinden ekleyecek.
 */
export interface ConditionInfo {
  id: string;
  name: string;
}

export const CONDITIONS: ConditionInfo[] = [{ id: 'hypothyroid', name: 'Hipotiroidi' }];
