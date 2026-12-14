import { db } from '../db';
import { todayStr } from './date';

const TABLES = [
  'profile',
  'foods',
  'foodLogs',
  'waterLogs',
  'weights',
  'measurements',
  'meta',
  'meds',
  'medLogs',
  'labs',
  'dailyNotes',
  'exercises',
] as const;
const APP_ID = 'kilo-takip';

interface BackupFile {
  app: string;
  version: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function createBackup(): Promise<File> {
  const tables: Record<string, unknown[]> = {};
  for (const name of TABLES) tables[name] = await db.table(name).toArray();
  const data: BackupFile = { app: APP_ID, version: db.verno, exportedAt: new Date().toISOString(), tables };
  return new File([JSON.stringify(data)], `kilo-takip-yedek-${todayStr()}.json`, { type: 'application/json' });
}

/** Telefonda paylaşım menüsünü açar (Dosyalar/Drive/WhatsApp'a kaydedilebilir); desteklenmiyorsa indirir. true = kaydedildi. */
export async function saveBackup(): Promise<boolean> {
  if (!(await shareOrDownload(await createBackup()))) return false;
  await db.profile.update(1, { lastBackupAt: new Date().toISOString() });
  return true;
}

/** Dosyayı paylaşım menüsüyle verir, desteklenmiyorsa indirir. false = kullanıcı vazgeçti. */
export async function shareOrDownload(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name });
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      throw e;
    }
  } else {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
  return true;
}

/** Yedeği yükler: mevcut tüm verinin yerine geçer. */
export async function restoreBackup(file: File): Promise<void> {
  let data: BackupFile;
  try {
    data = JSON.parse(await file.text());
  } catch {
    throw new Error('Dosya okunamadı. Doğru yedek dosyasını seçtiğinden emin ol.');
  }
  if (data?.app !== APP_ID || typeof data.tables !== 'object') {
    throw new Error('Bu dosya bir Kilo Takip yedeği değil.');
  }
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) {
      const rows = data.tables[name];
      await db.table(name).clear();
      if (Array.isArray(rows) && rows.length) await db.table(name).bulkPut(rows);
    }
  });
}
