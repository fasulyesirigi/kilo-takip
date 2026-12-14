# Kilo Takip

İki kişilik (Yavuz + kız arkadaşı) kişisel kilo/beslenme/sağlık takip PWA'sı. Android + iPhone, ana ekrana eklenerek kullanılır.

- Durum ve plan: `docs/PLAN.md` (yeni session'da yalnızca bunu oku).
- Yığın: Vite + Preact + TypeScript, Dexie (IndexedDB), Chart.js, vite-plugin-pwa, Vitest.
- Backend yok; veri sadece telefonda. Yedek = JSON dışa/içe aktarma (`src/lib/backup.ts`).
- Yayın: GitHub Pages, `main`'e push → `.github/workflows/deploy.yml`. `base` = `/kilo-takip/`.

## Kurallar
- UI metinleri Türkçe. Tıbbi karar verme; uyarılar "doktorunla konuş" dilinde.
- Hesaplama/kural mantığı `src/lib` ve `src/conditions` altında, saf fonksiyon + Vitest testi.
- DB şeması değişirse `db.ts`'de yeni `version(n)` ekle, eskisini silme.
- Hazır yemek listesine ekleme: `src/data/foods.ts` + `SEED_VERSION` arttır.
- Değişiklik sonrası: `npm test` ve `npm run build` geçmeli. Push'u Yavuz onaylamadan yapma.

## Komutlar
- `npm run dev` geliştirme, `npm test`, `npm run build`, `npm run icons` (ikonları yeniden üret).
