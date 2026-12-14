/** VAPID (RFC 8292) imzası: WebCrypto ile ES256 JWT. Payload'suz push için şifreleme gerekmez. */

const enc = new TextEncoder();

export function b64url(bytes: Uint8Array | ArrayBuffer): string {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64urlDecode(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Özel JWK'den uygulama sunucusu açık anahtarı (0x04 || x || y, base64url) */
export function publicKeyFromJwk(jwk: JsonWebKey): string {
  const x = b64urlDecode(jwk.x!);
  const y = b64urlDecode(jwk.y!);
  const raw = new Uint8Array(65);
  raw[0] = 4;
  raw.set(x, 1);
  raw.set(y, 33);
  return b64url(raw);
}

export async function vapidAuth(endpoint: string, jwk: JsonWebKey, subject: string, now = Date.now()): Promise<string> {
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const header = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64url(
    enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: subject })),
  );
  const input = `${header}.${claims}`;
  // WebCrypto ECDSA imzası zaten JWT'nin istediği r||s (64 bayt) biçiminde
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(input));
  return `vapid t=${input}.${b64url(sig)}, k=${publicKeyFromJwk(jwk)}`;
}
