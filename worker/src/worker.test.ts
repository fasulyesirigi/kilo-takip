import { describe, expect, it } from 'vitest';
import { dueSubs, localParts, slotDue, validSlots, type StoredSub } from './schedule';
import { b64urlDecode, vapidAuth } from './vapid';

describe('localParts', () => {
  it('UTC anı İstanbul saatine çevirir (UTC+3)', () => {
    expect(localParts(new Date('2026-12-14T04:00:00Z'), 'Europe/Istanbul')).toEqual({ date: '2026-12-14', hm: '07:00' });
    expect(localParts(new Date('2026-12-14T22:30:00Z'), 'Europe/Istanbul')).toEqual({ date: '2026-12-15', hm: '01:30' });
  });
});

describe('slotDue', () => {
  const cycle = { time: '21:00', cycle: { start: '2026-12-01', on: 21, off: 7 } };
  it('günlük slot sadece saatinde', () => {
    expect(slotDue({ time: '07:00' }, '2026-12-14', '07:00')).toBe(true);
    expect(slotDue({ time: '07:00' }, '2026-12-14', '07:01')).toBe(false);
  });
  it('21/7 döngüsünde ara haftası atlanır', () => {
    expect(slotDue(cycle, '2026-12-21', '21:00')).toBe(true); // 21. gün
    expect(slotDue(cycle, '2026-12-22', '21:00')).toBe(false); // ara 1. gün
    expect(slotDue(cycle, '2026-12-29', '21:00')).toBe(true); // yeni kutu
    expect(slotDue(cycle, '2026-11-30', '21:00')).toBe(false); // başlamadan önce
  });
});

describe('dueSubs', () => {
  it('saat dilimine göre o dakikadaki abonelikleri seçer', () => {
    const subs: Record<string, StoredSub> = {
      a: { sub: { endpoint: 'https://x/a' }, tz: 'Europe/Istanbul', slots: [{ time: '07:00' }], updatedAt: '' },
      b: { sub: { endpoint: 'https://x/b' }, tz: 'Europe/Istanbul', slots: [{ time: '08:00' }], updatedAt: '' },
      c: { sub: { endpoint: 'https://x/c' }, tz: 'Bozuk/Dilim', slots: [{ time: '07:00' }], updatedAt: '' },
    };
    expect(dueSubs(subs, new Date('2026-12-14T04:00:20Z'))).toEqual(['a']);
  });
});

describe('validSlots', () => {
  it('geçerli slotları kabul eder, bozuk olanı reddeder', () => {
    expect(validSlots([{ time: '07:00' }, { time: '21:00', cycle: { start: '2026-12-01', on: 21, off: 7 } }])).toHaveLength(2);
    expect(validSlots([{ time: '7:00' }])).toBeNull();
    expect(validSlots([{ time: '25:00' }])).toBeNull();
    expect(validSlots('x')).toBeNull();
    expect(validSlots([{ time: '07:00', cycle: { start: 'dün', on: 21, off: 7 } }])).toBeNull();
  });
});

describe('vapidAuth', () => {
  it('açık anahtarla doğrulanabilen ES256 JWT üretir', async () => {
    const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', privateKey);
    const header = await vapidAuth('https://fcm.googleapis.com/fcm/send/abc', jwk, 'https://ornek.test/', 0);
    const m = header.match(/^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/)!;
    expect(m).toBeTruthy();
    const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(m[2])));
    expect(claims).toEqual({ aud: 'https://fcm.googleapis.com', exp: 12 * 3600, sub: 'https://ornek.test/' });
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      b64urlDecode(m[3]),
      new TextEncoder().encode(`${m[1]}.${m[2]}`),
    );
    expect(ok).toBe(true);
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', publicKey));
    expect(b64urlDecode(m[4])).toEqual(raw);
  });
});
