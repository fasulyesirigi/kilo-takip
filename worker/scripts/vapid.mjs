// VAPID özel anahtarı üretir ve JWK olarak stdout'a yazar. Ekrana basmadan doğrudan secret'a aktar:
//   node scripts/vapid.mjs | npx wrangler secret put VAPID_PRIVATE_JWK
// Anahtarı değiştirirsen telefonlarda bildirimi kapatıp yeniden açmak gerekir.
const { privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await crypto.subtle.exportKey('jwk', privateKey);
process.stdout.write(JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }));
