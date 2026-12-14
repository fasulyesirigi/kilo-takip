import type { Med } from '../types';
import type { PushSlot } from '../../worker/src/schedule';

/**
 * Bildirim sunucusu (Cloudflare Worker, `worker/`). Kurulumdan sonra
 * `https://kilo-takip-push.<hesap>.workers.dev` adresini buraya yaz. Boşsa bildirim kartı "kurulmadı" der.
 */
export const PUSH_API = '';

export type PushSupport = 'ok' | 'no-server' | 'unsupported' | 'ios-install' | 'denied';

/** Sunucuya sadece saatler ve döngü bilgisi gider; ilaç adı/dozu gitmez. */
export function buildSlots(meds: Med[]): PushSlot[] {
  const seen = new Map<string, PushSlot>();
  for (const m of meds) {
    if (!m.active) continue;
    for (const time of m.times) {
      const s = m.schedule;
      const slot: PushSlot = s.kind === 'cycle' ? { time, cycle: { start: s.startDate, on: s.onDays, off: s.offDays } } : { time };
      seen.set(JSON.stringify(slot), slot);
    }
  }
  // Aynı saatte günlük bir slot varsa o saatin döngülü slotları gereksiz
  const daily = new Set([...seen.values()].filter((s) => !s.cycle).map((s) => s.time));
  return [...seen.values()]
    .filter((s) => !s.cycle || !daily.has(s.time))
    .sort((a, b) => a.time.localeCompare(b.time) || JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

export function slotsKey(slots: PushSlot[]): string {
  return JSON.stringify(slots);
}

export function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function pushSupport(): PushSupport {
  if (!PUSH_API) return 'no-server';
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return ios && !standalone ? 'ios-install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

async function post(path: string, body: unknown): Promise<Response> {
  const res = await fetch(`${PUSH_API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res;
}

async function currentSub(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

/** Kullanıcı dokunuşuyla çağrılmalı (iOS izni ancak böyle ister). */
export async function enablePush(slots: PushSlot[]): Promise<void> {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Bildirim izni verilmedi.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const key = await (await fetch(`${PUSH_API}/vapid`)).text();
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(key) });
  }
  await sendSlots(sub, slots);
}

async function sendSlots(sub: PushSubscription, slots: PushSlot[]): Promise<void> {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Istanbul';
  await post('/subscribe', { sub: sub.toJSON(), tz, slots });
}

export async function disablePush(): Promise<void> {
  const sub = await currentSub();
  if (!sub) return;
  await post('/unsubscribe', { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe();
}

/** İlaç saatleri değiştiyse sunucuyu güncelle. Abonelik tarayıcıda kaybolduysa false döner. */
export async function syncPush(slots: PushSlot[]): Promise<boolean> {
  const sub = await currentSub();
  if (!sub) return false;
  await sendSlots(sub, slots);
  return true;
}

export async function testPush(): Promise<void> {
  const sub = await currentSub();
  if (!sub) throw new Error('Bu cihazda abonelik yok.');
  const r = (await (await post('/test', { endpoint: sub.endpoint })).json()) as { result: string };
  if (r.result !== 'ok') throw new Error(`Gönderilemedi (${r.result}).`);
}
