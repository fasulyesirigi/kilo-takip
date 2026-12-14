import { useEffect, useState } from 'preact/hooks';
import { db, useLive } from '../db';
import { buildSlots, disablePush, enablePush, pushSupport, slotsKey, syncPush, testPush } from '../lib/push';

interface PushMeta {
  enabled: boolean;
  /** Sunucuya en son gönderilen slotlar (değişmediyse tekrar gönderilmez) */
  key: string;
}

const getMeta = async () => ((await db.meta.get('push'))?.value as PushMeta | undefined) ?? { enabled: false, key: '' };
const setMeta = (v: PushMeta) => db.meta.put({ key: 'push', value: v });
const activeMeds = () => db.meds.where('active').equals(1).toArray();

/** Uygulama açıkken ilaç saatleri değişirse bildirim sunucusunu günceller (App'te bir kez çağrılır). */
export function usePushSync() {
  const meds = useLive(activeMeds, []);
  useEffect(() => {
    if (!meds || pushSupport() !== 'ok') return;
    (async () => {
      const meta = await getMeta();
      if (!meta.enabled) return;
      const slots = buildSlots(meds);
      const key = slotsKey(slots);
      if (key === meta.key) return;
      if (await syncPush(slots)) await setMeta({ enabled: true, key });
      else await setMeta({ enabled: false, key: '' }); // tarayıcı aboneliği silmiş: kart tekrar açtırır
    })().catch((e) => console.warn('push sync', e));
  }, [meds]);
}

const SUPPORT_TEXT = {
  'no-server': 'Bildirim sunucusu henüz kurulmadı.',
  unsupported: 'Bu tarayıcı bildirimleri desteklemiyor.',
  'ios-install': "iPhone'da bildirim için önce Paylaş → Ana Ekrana Ekle ile uygulamayı kur, sonra ana ekrandaki simgeden aç.",
  denied: 'Bildirim izni reddedilmiş. Telefonun ayarlarından bu uygulamaya bildirim izni ver.',
} as const;

export function PushCard() {
  const meta = useLive(getMeta, []);
  const meds = useLive(activeMeds, []) ?? [];
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const support = pushSupport();

  const run = (fn: () => Promise<string>) => async () => {
    setBusy(true);
    setMsg('');
    try {
      setMsg(await fn());
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const slots = buildSlots(meds);
  const enable = run(async () => {
    await enablePush(slots);
    await setMeta({ enabled: true, key: slotsKey(slots) });
    return 'Bildirimler açıldı.';
  });
  const disable = run(async () => {
    await disablePush();
    await setMeta({ enabled: false, key: '' });
    return 'Bildirimler kapatıldı.';
  });
  const test = run(async () => {
    await testPush();
    return 'Deneme bildirimi gönderildi; birkaç saniye içinde gelmeli.';
  });

  return (
    <section class="card">
      <h3>İlaç bildirimleri</h3>
      {support !== 'ok' ? (
        <p class="hint">{SUPPORT_TEXT[support]}</p>
      ) : (
        <>
          <p class="hint">
            İlaç saatinde uygulama kapalıyken de bildirim gelir. Sunucuya sadece saatler gider; ilaç adları telefonda kalır.
            {meta?.enabled && slots.length > 0 && ` Saatler: ${slots.map((s) => s.time).join(', ')}.`}
            {meta?.enabled && !slots.length && ' Henüz aktif ilaç yok.'}
          </p>
          <div class="btn-row">
            {meta?.enabled ? (
              <>
                <button class="btn" disabled={busy} onClick={test}>
                  Deneme gönder
                </button>
                <button class="btn ghost" disabled={busy} onClick={disable}>
                  Kapat
                </button>
              </>
            ) : (
              <button class="btn primary" disabled={busy || !meta} onClick={enable}>
                Bildirimleri aç
              </button>
            )}
          </div>
          <p class="hint">Takvim (.ics) hatırlatması yedek olarak açık kalabilir.</p>
        </>
      )}
      {msg && <p class="small">{msg}</p>}
    </section>
  );
}
