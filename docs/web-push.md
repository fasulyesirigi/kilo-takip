# Web Push kurulumu (Cloudflare Worker)

Sunucu: `worker/` (her dakika cron + KV). Sağlık verisi tutmaz: sadece push aboneliği, saat dilimi ve ilaç saatleri
(döngülü ilaçlar için başlangıç + 21/7). Push boş gönderilir; ilaç adını telefondaki service worker
(`public/push-sw.js`) IndexedDB'den okur. Ücretsiz plan yeter (dakikada 1 KV okuma = günde 1440).

## Bir kerelik kurulum (PowerShell, `worker` klasöründe)
1. Cloudflare hesabı aç (ücretsiz), sonra: `npx.cmd wrangler login`
2. KV oluştur: `npx.cmd wrangler kv namespace create SUBS` → çıkan `id`'yi `wrangler.toml`'daki `KV_ID_BURAYA` yerine yaz.
3. VAPID anahtarını üretip ekrana basmadan secret'a aktar (Git Bash):
   `node scripts/vapid.mjs | npx wrangler secret put VAPID_PRIVATE_JWK`
   (PowerShell pipe'ı da çalışır ama sonuna satır sonu ekleyebilir; Git Bash daha güvenli.)
4. Yayınla: `npx.cmd wrangler deploy` → çıkan `https://kilo-takip-push.<hesap>.workers.dev` adresini
   `src/lib/push.ts` içindeki `PUSH_API`'ye yaz, commit + push (Pages deploy).
5. Telefonda: Ayarlar → İlaç bildirimleri → "Bildirimleri aç" → "Deneme gönder".
   iPhone: uygulama ana ekrana eklenmiş olmalı ve oradan açılmalı (iOS 16.4+).

## Notlar
- İlaç eklenince/saat değişince uygulama açıldığında sunucu otomatik güncellenir (`usePushSync`).
- Anahtar değişirse telefonlarda bildirimi kapatıp yeniden açmak gerekir.
- Yerel deneme: `worker/.dev.vars` (git'te yok) + `npx.cmd wrangler dev --test-scheduled`, cron için `/__scheduled`.
- Loglar: `npx.cmd wrangler tail`.
