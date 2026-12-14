# Kilo Takip PWA — MVP Planı

## Durum (2026-12-14)
- Faz 1 tamam ve yayında: https://fasulyesirigi.github.io/kilo-takip/ (repo fasulyesirigi/kilo-takip, Pages = GitHub Actions). Telefonda kurulum ve kullanım çalışıyor (Yavuz doğruladı).
- Not: Claude'un tarayıcı paneli service worker kaydına izin vermiyor; SW/offline testi telefonda yapılır.
- Faz 2 yayında (8448387): ilaçlar (`/ilaclar`: günlük/döngülü takvim, Aldım/Atla/+30 dk, uyum %, stok, .ics), kural motoru (`src/conditions/`: types, index, hypothyroid, useRuleCtx), Bugün'de ilaç + kural kartları, yemek eklerken uyarı, Sağlık (`/saglik`: enerji 1–5 + not, tahliller, sonraki tahlil tarihi), Ayarlar'da kahvaltı bekleme 30/45/60. DB `version(2)`. Testler: `lib/meds.test.ts`, `conditions/hypothyroid.test.ts`.
- Telefonda test edilecek: .ics'in Android/iPhone takvimine eklenmesi, 6 sekmeli alt menü, ilaç formu sheet'i.
- Kişi + program (f74dd59, yayında): ilk girişte Yavuz/Kardelen seçimi (`profile.person`), `/program` ekranı (beslenme/spor), Bugün'de günün sporu kartı. Program API'siz: Yavuz ayrı Claude oturumunda `docs/program-prompt.md` ile JSON üretir, telefonda yapıştırır (`meta.program`). `src/data/programs.ts` gömülü program için var ama repo PUBLIC: sağlık bilgisi koymadan önce Yavuz'a sor.
- Faz 3 yayında (5552f30), telefonda doğrulandı: egzersiz kaydı `/spor` (`screens/Exercise.tsx`; Bugün'deki spor kartından ve Program'dan açılır, alt menüde yok). `lib/exercise.ts`: ~25 aktivite MET tablosu (Compendium yaklaşık), kcal = MET×kg×saat, program maddesi → aktivite eşleştirme + "30 dk" → süre, haftalık özet (150 dk kardiyo + 2 gün direnç). Program günlerinde "✓ Yapıldı". Enerji ≤2 ise hafif tut notu. Ayarlar: "yakılan kaloriyi hedefe ekle" (`profile.exerciseAddBack`, varsayılan kapalı). DB `version(3)` `exercises`, yedeğe eklendi. Test: `lib/exercise.test.ts`.
- Sıradaki: Faz 4 (pmos profili; önce "Açık sorular"ı Kardelen'e sor).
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

### hypothyroid (Euthyrox)
- Sabah ilacı alındı → 30 dk kahvaltı sayacı (ayarlanabilir 30–60).
- Sayaç bitmeden yemek/kahve kaydı → uyarı.
- Kalsiyum/demir/magnezyum/antasit takviyesi ilaçtan <4 saat → uyarı.
- Soya / çok yüksek lif ilaç saatine yakınsa → bilgi notu (yasak değil).
- Biotin takviyesi + yaklaşan tahlil → uyarı (süreyi doktorla teyit et).
- Başlangıca göre %5 ve %10 kilo kaybında → "TSH kontrolünü doktorunla konuş".
- Tahlil hatırlatması: kullanıcının girdiği tarih (varsayılan son tahlil + 6 ay).
- Egzersiz: kısıt yok; kademeli program, enerji 1–5 düşükse hafifletme önerisi.
- Tüm metinlerde: doz değişikliği kararı doktorun.

### pmos (partner: PMOS, eski adıyla PKOS/PCOS; Diane-35 + Ocean Polisitol)
UI'da "PMOS (PKOS)" göster; kod id'si `pmos`.
- Diane: günde 1, aynı saat; **21 gün hap + 7 gün ara** döngüsü (kutu prospektüsüne göre teyit). Kutu günü göstergesi (ör. 12/21, ara haftası). Faz 2 ilaç modeli döngüsel takvimi desteklemeli.
- Unutulan hap: gecikme süresine göre prospektüsteki talimatı göster (Diane'de sınır 12 saat olarak biliniyor; metni prospektüsten teyit et). Kesin yorum yapma.
- Hap sonrası 3–4 saat içinde kusma/ishal kaydı → "koruma etkilenebilir, prospektüse bak" uyarısı.
- Bilgi notu: sigara + kombine hap pıhtı riskini artırır; bacakta ağrı/şişlik, ani nefes darlığı → acil. Diane'nin ne kadar süre kullanılacağı doktor kararı.
- Polisitol (inositol + folik asit içerdiği biliniyor, içerik/doz kutudan teyit): kutudaki kullanıma göre hatırlatma.
- Diyet: düşük glisemik yük önerisi; yemeklere `rafine-karb`/`sekerli` etiketi ekle, öğünde protein+lif varsa olumlu geri bildirim. %5–10 kilo kaybında "belirtiler iyileşebilir" motivasyon notu.
- Egzersiz: haftada ~150 dk aerobik + 2 gün direnç (insülin duyarlılığı için genel öneri).
- Opsiyonel takip: adet düzeni/hap kutusu, sivilce/kıllanma (1–5) — Faz 4'te partnere sorulacak.

## Yemek veritabanı
~250 kayıt, JSON seed: çorbalar, ana yemekler, pilav/makarna, hamur işleri, kahvaltılık, süt ürünleri, et/tavuk/balık, sebze/meyve, içecekler, tatlılar, atıştırmalıklar. Türk porsiyon birimleri: kase, tabak, dilim, adet, yemek kaşığı, çay bardağı, su bardağı, avuç. Değerler genel kaynaklara dayalı yaklaşık değerler; kullanıcı düzenleyebilir.

## Fazlar (her faz = ayrı session)
1. **Temel**: proje iskeleti, PWA, Dexie, kurulum, hesaplamalar + testler, Bugün ekranı, yemek ekleme + seed DB, su, tartı/trend, yedek. GitHub Pages deploy.
2. **İlaç + hipotiroid**: ilaç modülü, .ics, kural motoru, hypothyroid profili, Sağlık ekranı.
3. **Egzersiz**: program + kayıt + MET tablosu.
4. **Partner profili**: `pmos` profili (yukarıda).
5. **Cila (opsiyonel)**: seri/rozetler, haftalık özet, doktor için PDF özet, Web Push.

## Açık sorular (Faz 4 başında partnere)
- Diane 21/7 mi kullanıyor, hangi saatte? Polisitol günde kaç kez, aç/tok?
- Sigara kullanıyor mu? (uyarı metni için)
- Adet/semptom takibi istiyor mu?
