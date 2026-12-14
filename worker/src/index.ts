import { dueSubs, validSlots, type StoredSub } from './schedule';
import { b64url, publicKeyFromJwk, vapidAuth } from './vapid';

/** Kullandığımız kadar Cloudflare tipi (ayrı paket kurmamak için) */
interface KV {
  get(key: string, type: 'json'): Promise<unknown>;
  put(key: string, value: string): Promise<void>;
}
interface Env {
  SUBS: KV;
  /** `wrangler secret put VAPID_PRIVATE_JWK` (scripts/vapid.mjs çıktısı) */
  VAPID_PRIVATE_JWK: string;
  VAPID_SUBJECT: string;
  ALLOWED_ORIGIN: string;
}
interface ScheduledEvent {
  scheduledTime: number;
}
interface Ctx {
  waitUntil(p: Promise<unknown>): void;
}

const KEY = 'subs';
const MAX_SUBS = 20;

async function load(env: Env): Promise<Record<string, StoredSub>> {
  return ((await env.SUBS.get(KEY, 'json')) as Record<string, StoredSub> | null) ?? {};
}

async function idOf(endpoint: string): Promise<string> {
  return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint))).slice(0, 22);
}

/** Boş gövdeli push. Sonuç: 'ok' | 'gone' (abonelik silinmeli) | 'error' */
async function send(env: Env, endpoint: string): Promise<'ok' | 'gone' | 'error'> {
  const auth = await vapidAuth(endpoint, JSON.parse(env.VAPID_PRIVATE_JWK), env.VAPID_SUBJECT);
  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: auth, TTL: '3600', Urgency: 'high' },
    });
  } catch (e) {
    console.log('push ağ hatası', String(e));
    return 'error';
  }
  if (res.status === 404 || res.status === 410) return 'gone';
  if (!res.ok) {
    console.log('push hata', res.status, await res.text());
    return 'error';
  }
  return 'ok';
}

function cors(env: Env, res: Response): Response {
  res.headers.set('Access-Control-Allow-Origin', env.ALLOWED_ORIGIN);
  res.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  return res;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

async function handle(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (req.method === 'GET' && url.pathname === '/vapid') {
    return new Response(publicKeyFromJwk(JSON.parse(env.VAPID_PRIVATE_JWK)));
  }
  if (req.method !== 'POST') return json({ error: 'not found' }, 404);

  const body = (await req.json().catch(() => null)) as Record<string, any> | null;
  const endpoint: unknown = body?.sub?.endpoint ?? body?.endpoint;
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 1000) {
    return json({ error: 'endpoint' }, 400);
  }
  const id = await idOf(endpoint);
  const subs = await load(env);

  switch (url.pathname) {
    case '/subscribe': {
      const slots = validSlots(body!.slots);
      const tz = typeof body!.tz === 'string' ? body!.tz : 'Europe/Istanbul';
      if (!slots) return json({ error: 'slots' }, 400);
      if (!subs[id] && Object.keys(subs).length >= MAX_SUBS) return json({ error: 'full' }, 429);
      subs[id] = { sub: { endpoint, keys: body!.sub.keys }, tz, slots, updatedAt: new Date().toISOString() };
      await env.SUBS.put(KEY, JSON.stringify(subs));
      return json({ ok: true, slots: slots.length });
    }
    case '/unsubscribe': {
      if (subs[id]) {
        delete subs[id];
        await env.SUBS.put(KEY, JSON.stringify(subs));
      }
      return json({ ok: true });
    }
    case '/test': {
      if (!subs[id]) return json({ error: 'kayıtlı değil' }, 404);
      return json({ result: await send(env, endpoint) });
    }
  }
  return json({ error: 'not found' }, 404);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    return cors(env, await handle(req, env).catch((e) => json({ error: String(e) }, 500)));
  },

  /** Her dakika: o dakikaya denk gelen ilaç saatleri için push gönder. */
  async scheduled(event: ScheduledEvent, env: Env, ctx: Ctx): Promise<void> {
    ctx.waitUntil(
      (async () => {
        const subs = await load(env);
        const ids = dueSubs(subs, new Date(event.scheduledTime));
        if (!ids.length) return;
        const results = await Promise.all(ids.map((id) => send(env, subs[id].sub.endpoint)));
        const gone = ids.filter((_, i) => results[i] === 'gone');
        if (gone.length) {
          for (const id of gone) delete subs[id];
          await env.SUBS.put(KEY, JSON.stringify(subs));
        }
      })(),
    );
  },
};
