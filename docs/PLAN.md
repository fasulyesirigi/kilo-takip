# Kilo Takip PWA — MVP Planı

## Durum (2026-12-14)
- Faz 1 tamam (lokal): kurulum, Bugün, yemek ekle + ~230 hazır yemek, su, tartı/trend, bel, hedef override, yedek. Test + build geçiyor, tarayıcıda mobil boyutta denendi. Yedek al/yükle telefonda henüz denenmedi.
- Sıradaki: GitHub repo `kilo-takip` (public) oluştur + push (onay bekliyor), Pages source = GitHub Actions, telefonlarda kurulum testi. Sonra Faz 2.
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

## Yemek veritabanı
~250 kayıt, JSON seed: çorbalar, ana yemekler, pilav/makarna, hamur işleri, kahvaltılık, süt ürünleri, et/tavuk/balık, sebze/meyve, içecekler, tatlılar, atıştırmalıklar. Türk porsiyon birimleri: kase, tabak, dilim, adet, yemek kaşığı, çay bardağı, su bardağı, avuç. Değerler genel kaynaklara dayalı yaklaşık değerler; kullanıcı düzenleyebilir.

## Fazlar (her faz = ayrı session)
1. **Temel**: proje iskeleti, PWA, Dexie, kurulum, hesaplamalar + testler, Bugün ekranı, yemek ekleme + seed DB, su, tartı/trend, yedek. GitHub Pages deploy.
2. **İlaç + hipotiroid**: ilaç modülü, .ics, kural motoru, hypothyroid profili, Sağlık ekranı.
3. **Egzersiz**: program + kayıt + MET tablosu.
4. **Partner profili**: kız arkadaşının hastalık profili (bilgi gelince).
5. **Cila (opsiyonel)**: seri/rozetler, haftalık özet, doktor için PDF özet, Web Push.

## Açık sorular
- Partnerin hastalığı/ilaçları (Faz 4).
- GitHub repo adı ve public/private (Pages private repoda ücretli plan ister).
