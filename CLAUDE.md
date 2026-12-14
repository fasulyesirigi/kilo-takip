# Kilo Takip

İki kişilik kişisel kilo/beslenme/sağlık takip PWA'sı (Yavuz: Android, partner: iPhone).
Canlı: https://fasulyesirigi.github.io/kilo-takip/ · Repo: fasulyesirigi/kilo-takip

## Session başlangıcı (maliyet)
- Sadece `docs/PLAN.md`'yi oku. Projeyi tarama, `ls`/Glob ile keşif yapma: dosya haritası aşağıda.
- Dosyanın sadece ilgili kısmını oku (Grep ile satırı bul, Read'de offset/limit). `src/data/foods.ts` büyük: tamamını okuma, ekleme yapacaksan sonuna/ilgili kategoriye Grep ile git.
- `package-lock.json`, `dist/`, `node_modules/` okuma.
- Bir session = bir faz/iş adımı. Adım bitince PLAN.md'nin "Durum" bölümünü güncelle (≤8 KB), yeni session öner.

## Dosya haritası
- `src/types.ts` veri tipleri · `src/db.ts` Dexie şeması + `useLive` hook + seed
- `src/lib/calc.ts` kalori/protein/su/trend/arama (+ `calc.test.ts`) · `date.ts` · `backup.ts` · `router.ts`
- `src/data/foods.ts` hazır yemekler (`SEED_VERSION`) · `src/conditions/index.ts` hastalık profilleri
- `src/screens/` Setup, Today (+`MEALS`), AddFood, Progress, Settings · `src/components/` ProfileForm, ui (Ring/Bar/Stepper), WeightChart
- `src/styles.css` tek stil dosyası (CSS değişkenleri, light/dark)
- `worker/` Web Push için Cloudflare Worker (ayrı package.json; testleri kök Vitest'te) · `public/push-sw.js` SW push handler · kurulum `docs/web-push.md`

## Doğrulama (ucuzdan pahalıya)
1. `npm.cmd test` ve `npm.cmd run build`: her değişiklikte zorunlu, çoğu zaman yeterli.
2. Tarayıcı: sadece UI değiştiyse. Dev sunucu `.claude/launch.json` → `kilo-takip-dev`. Screenshot yerine `get_page_text`/`find`; görsel gerekiyorsa `scale: 0.5`.
3. Service worker/offline Claude'un tarayıcı panelinde ÇALIŞMAZ (ortam kısıtı); bunu deneme, telefonda Yavuz test eder.

## Ortam notları
- Windows + PowerShell: `npm` yerine `npm.cmd`. Node: `C:\Program Files\nodejs`.
- Commit mesajı: çok satırlıysa scratchpad'e dosya yaz, `git commit -F <dosya>` (PowerShell here-string git'e bozuk gidiyor).
- Push = otomatik deploy (`.github/workflows/deploy.yml`, test+build+Pages). **Push'u Yavuz onaylamadan yapma.**

## Kod kuralları
- Yığın: Vite + Preact + TS, Dexie, Chart.js, vite-plugin-pwa, Vitest. Yeni bağımlılık ekleme gerekmedikçe.
- UI metinleri Türkçe. Tıbbi karar verme; uyarılar "doktorunla konuş" dilinde.
- Mantık `src/lib` ve `src/conditions` altında saf fonksiyon + Vitest testi; ekranlar ince kalsın.
- DB şeması değişirse `db.ts`'de yeni `version(n)` ekle, eskisini silme (telefonlardaki veri korunmalı).
- Yemek listesine ekleme: `foods.ts` + `SEED_VERSION` arttır.
