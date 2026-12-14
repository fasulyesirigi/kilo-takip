/* Web Push: sunucu boş push gönderir; hangi ilacın zamanı olduğunu burada telefondaki IndexedDB'den buluruz.
   Workbox'ın ürettiği sw.js bu dosyayı importScripts ile yükler (vite.config.ts). */

const DB_NAME = 'kilo-takip';
/** Cron gecikmesine pay: şu andan bu kadar dakika önceki dozlar "şimdi" sayılır */
const WINDOW_MIN = 15;

function pad(n) {
  return String(n).padStart(2, '0');
}
function dateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function minutesOf(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}
function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}
function dueOn(med, date) {
  const s = med.schedule;
  if (!s || s.kind === 'daily') return true;
  const d = dayDiff(s.startDate, date);
  return d >= 0 && d % (s.onDays + s.offDays) < s.onDays;
}

function readAll(storeName, db) {
  return new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    // DB yoksa oluşturma: uygulamanın şemasını bozmasın
    req.onupgradeneeded = () => {
      req.transaction.abort();
    };
  });
}

/** Şu an zamanı gelmiş ve henüz işaretlenmemiş dozlar: [{ name, dose, slot }] ; due: zamanı gelen toplam */
async function dueDoses(now) {
  const db = await openDb();
  try {
    const today = dateStr(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const meds = (await readAll('meds', db)).filter((m) => m.active === 1 && dueOn(m, today));
    const logs = (await readAll('medLogs', db)).filter((l) => l.date === today && l.status !== 'snoozed');
    const due = [];
    for (const m of meds) {
      for (const slot of m.times) {
        const diff = nowMin - minutesOf(slot);
        if (diff >= -1 && diff <= WINDOW_MIN) due.push({ name: m.name, dose: m.dose, slot, done: logs.some((l) => l.medId === m.id && l.slot === slot) });
      }
    }
    return due;
  } finally {
    db.close();
  }
}

async function showReminder() {
  let title = 'Kilo Takip';
  let body = 'Bildirimler çalışıyor ✓';
  try {
    const due = await dueDoses(new Date());
    const open = due.filter((d) => !d.done);
    if (open.length) {
      title = open.map((d) => `${d.name}${d.dose ? ` ${d.dose}` : ''}`).join(', ');
      body = `Saat ${open[0].slot}: alma zamanı. Aldıysan uygulamada işaretle.`;
    } else if (due.length) {
      title = 'İlaç hatırlatması';
      body = 'Bu saatin dozunu zaten işaretlemişsin ✓';
    }
  } catch (e) {
    title = 'İlaç hatırlatması';
    body = 'İlaç zamanı. Uygulamayı açıp kontrol et.';
  }
  return self.registration.showNotification(title, {
    body,
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: 'ilac',
    renotify: true,
    data: { url: self.registration.scope },
  });
}

self.addEventListener('push', (event) => {
  event.waitUntil(showReminder());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
      return self.clients.openWindow(url);
    }),
  );
});
