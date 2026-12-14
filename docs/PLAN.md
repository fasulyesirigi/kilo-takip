# Kilo Takip PWA — MVP Planı

## Durum (2026-12-14)
- Faz 1 tamam ve yayında: https://fasulyesirigi.github.io/kilo-takip/ (repo fasulyesirigi/kilo-takip, Pages = GitHub Actions). Telefonda kurulum ve kullanım çalışıyor (Yavuz doğruladı).
- Not: Claude'un tarayıcı paneli service worker kaydına izin vermiyor; SW/offline testi telefonda yapılır.
- Faz 2 yayında (8448387): ilaçlar, .ics, kural motoru, hipotiroid, Sağlık. Detay: `docs/archive/faz-notlari.md`.
- Telefonda test edilecek: .ics'in Android/iPhone takvimine eklenmesi, 6 sekmeli alt menü, ilaç formu sheet'i.
- Kişi + program (f74dd59, yayında): ilk girişte Yavuz/Kardelen seçimi (`profile.person`), `/program` ekranı (beslenme/spor), Bugün'de günün sporu kartı. Program API'siz: Yavuz ayrı Claude oturumunda `docs/program-prompt.md` ile JSON üretir, telefonda yapıştırır (`meta.program`). `src/data/programs.ts` gömülü program için var ama repo PUBLIC: sağlık bilgisi koymadan önce Yavuz'a sor.
- Faz 3 yayında (5552f30), telefonda doğrulandı: egzersiz kaydı `/spor`, MET tablosu, haftalık özet. Detay: arşiv.
- Faz 4 yayında (f592829): `conditions/pmos.ts` (kutu günü kartı, unutulan hap <12/≥12 saat, haptan ≤4 saat sonra kusma/ishal, sigara/pıhtı kartı, %5–10 kilo motivasyonu, şekerli/rafine-karb bilgi + protein/lif olumlu geri bildirim). `lib/cycle.ts` adet döngüsü. Sağlık'ta "Döngü ve belirtiler" (adet günü, sivilce/kıllanma 1–5, kusma/ishal), Ayarlar'da sigara, İlaçlar'da Diane-35 (21/7) + Polisitol hazır ekleme. Yeni MedTag: kombine-hap, inositol. Yemek etiketleri `GL_TAGS` (foods.ts, SEED_VERSION 2; ensureSeed mevcut hazır yemeklere etiket birleştirir). DB şeması değişmedi (yeni alanlar indekssiz). RuleCtx.yesterdayLogs eklendi. Test: `conditions/pmos.test.ts`.
- Kardelen'in telefonu: mevcut profilde condition yok; Ayarlar > Profil'de "PMOS (PKOS)" işaretlenmeli, sonra İlaçlar'dan Diane'yi ekleyip kutuya başladığı günü girmeli.
- Telefonda test edilecek: kutu günü kartı, unutulan hap kartı, Sağlık'taki döngü kartı.
- Faz 5b yayında (083a0d2): `lib/report.ts` (+test) dönem özeti. İlerleme'de "Son 7 gün" kartı (önceki haftaya göre fark, `components/WeekSummary.tsx`). `#/rapor` doktor özeti (Sağlık'tan link): kilo + haftalık ort., beslenme, ilaç uyumu, tahliller, PMOS döngü/belirtiler; `window.print()` + print CSS ile PDF. Telefonda yazdır → PDF testi bekliyor.
- Faz 5a yayında (ee5d017): seri + rozetler. `lib/badges.ts` (+test): bestStreak, su hedefi serisi, 12 rozet (kayıt serisi, su, egzersiz sayısı, kilo: 7 gün ort. en düşük değerden). Rozetler DB'de saklanmaz, geçmişten hesaplanır. Bugün'de kayıt + su serisi, İlerleme'de `components/Badges.tsx`.
- Faz 5c kod tamam (push bekliyor): Web Push. `worker/` (Cloudflare Worker, cron her dk, KV, VAPID; boş push), `public/push-sw.js` (ilaç adını IndexedDB'den okur), `lib/push.ts` (+test), Ayarlar'da `components/PushCard.tsx`, `usePushSync` App'te. Worker lokal wrangler dev ile denendi; gerçek push gönderimi denenmedi.
- Sıradaki: Yavuz Cloudflare kurulumunu yapar (`docs/web-push.md`), `PUSH_API` doldurulur, telefonda Android + iPhone test.
- Dev sunucu: `.claude/launch.json` → `kilo-takip-dev` (http://localhost:5173/kilo-takip/).

## Kararlar
- Platform: PWA (Android + iPhone, ana ekrana ekle). Hosting: GitHub Pages.
- Backend yok. Her telefon kendi verisini IndexedDB'de tutar; paylaşım yok.
- Yedek: JSON dışa/içe aktarma (Ayarlar).
- Yemek girişi: liste + porsiyon (AI yok, çevrimdışı çalışır).
- Detay: kalori + protein + su. Karbonhidrat/yağ gösterilmez (hastalık profili isterse açılır).
- Hastalık kuralları modüler "condition profile". Şu an: hipotiroid (Euthyrox 75). Partner profili sonra.

## Teknik yığın
- Vite + Preact + TypeScript (küçük bundle)
- Dexie (IndexedDB), Chart.js (grafik), vite-plugin-pwa (offline + manifest)
- Test: Vitest (hesaplama ve kural motoru)

## Bildirim kısıtı (önemli)
Sunucusuz bir web uygulaması, uygulama kapalıyken zamanlanmış bildirim gönderemiyor (Notification Triggers API iptal edildi; Web Push bir sunucu gerektiriyor).
- MVP: kritik hatırlatmalar (sabah ilacı) için tekrar eden takvim etkinliği (.ics) üret → telefonun takviminden bildirim gelir, iki platformda da güvenilir.
- Uygulama içi: açılışta bekleyen işleri göster (ilaç alınmadı, su eksik vb.).
- Faz 5 (opsiyonel): ücretsiz Cloudflare Worker + cron ile Web Push.

## Ekranlar
1. **Kurulum**: isim, cinsiyet, yaş, boy, kilo, hedef kilo, aktivite seviyesi, hastalık profili, ilaçlar.
2. **Bugün**: kalan kalori, protein, su; ilaç kartı (+ kahvaltı sayacı); seri; uyarılar.
3. **Yemek ekle**: ara → seç → porsiyon birimi + miktar → kcal/protein otomatik. Favoriler, son yenenler, "dünkü öğünü tekrarla", özel yemek ekleme.
4. **İlaçlar**: liste, alındı/atlandı/ertelendi, uyum %, kalan adet, takvime ekle (.ics).
5. **İlerleme**: tartı girişi, 7 günlük ortalama trend, bel ölçüsü, hedefe kalan.
6. **Egzersiz**: haftalık program, kayıt (tür + süre → MET ile kcal).
7. **Sağlık**: tahlil sonuçları (TSH, sT4), sonraki tahlil tarihi, enerji seviyesi (1–5) geçmişi.
8. **Ayarlar**: hedefleri elle değiştir (doktor değerleri), yedek al/yükle, takvim dosyaları.

## Hesaplamalar
- BMR: Mifflin-St Jeor. TDEE = BMR × aktivite çarpanı.
- Hedef = TDEE − 500 (≈0.5 kg/hafta). Alt sınır: erkek 1500, kadın 1200 kcal (genel öneri, ayarlanabilir).
- Protein: varsayılan 1.2 g/kg hedef kilo (ayarlanabilir; böbrek hastalığı vb. profil bunu değiştirir).
- Su: 30 ml/kg (ayarlanabilir).
- Egzersiz: kcal = MET × kg × saat. Yemek hedefine "geri eklenmez" (varsayılan; ayarlanabilir).
- Trend: 7 günlük hareketli ortalama.

## Veri modeli (Dexie tabloları)
- `profile` — tek kayıt: kişisel bilgiler, hedefler, aktif condition id'leri
- `foods` — id, ad, kcal/100g, protein/100g, birimler [{ad, gram}], etiketler (soya, yüksek lif, kafein, kalsiyum…), favori, özel mi
- `foodLogs` — tarih-saat, öğün, foodId, birim, miktar, hesaplanan kcal/protein
- `waterLogs` — tarih-saat, ml
- `meds` — ad, doz, saatler, aç/tok, kural etiketleri, stok adedi
- `medLogs` — medId, planlanan saat, durum, gerçek saat
- `supplements` — ad, etiket (kalsiyum, demir, magnezyum, antasit, biotin)
- `weights`, `measurements` — tarih, değer
- `exercises` — tarih, tür, süre, MET, kcal
- `labs` — tarih, test, değer, birim
- `dailyNotes` — tarih, enerji 1–5, not

## Kural motoru (condition profile)
Her profil bir TS modülü:
```ts
interface ConditionProfile {
  id: string; name: string;
  defaults?(p: Profile): Partial<Targets>;       // hedef ayarı
  onFoodLog?(ctx): Warning[];                    // yemek kaydında kontrol
  onSupplementLog?(ctx): Warning[];
  dashboardCards?(ctx): Card[];                  // Bugün ekranı
  periodicChecks?(ctx): Reminder[];              // tahlil vb.
  exercisePlan?(p: Profile): WeeklyPlan;
}
```

Profiller: `hypothyroid`, `pmos` (uygulandı; spesifikasyon `docs/archive/faz-notlari.md`).

## Yemek veritabanı
~250 kayıt, JSON seed: çorbalar, ana yemekler, pilav/makarna, hamur işleri, kahvaltılık, süt ürünleri, et/tavuk/balık, sebze/meyve, içecekler, tatlılar, atıştırmalıklar. Türk porsiyon birimleri: kase, tabak, dilim, adet, yemek kaşığı, çay bardağı, su bardağı, avuç. Değerler genel kaynaklara dayalı yaklaşık değerler; kullanıcı düzenleyebilir.

## Fazlar (her faz = ayrı session)
1. **Temel**: proje iskeleti, PWA, Dexie, kurulum, hesaplamalar + testler, Bugün ekranı, yemek ekleme + seed DB, su, tartı/trend, yedek. GitHub Pages deploy.
2. **İlaç + hipotiroid**: ilaç modülü, .ics, kural motoru, hypothyroid profili, Sağlık ekranı.
3. **Egzersiz**: program + kayıt + MET tablosu.
4. **Partner profili**: `pmos` profili (yukarıda).
5. **Cila (opsiyonel)**: seri/rozetler, haftalık özet, doktor için PDF özet, Web Push.

## Faz 4 cevapları (2026-12-14)
Diane 21/7, Polisitol günde 1, sigara: evet (Ayarlar'dan), adet + semptom takibi: evet.
