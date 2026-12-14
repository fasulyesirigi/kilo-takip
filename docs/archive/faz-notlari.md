# Faz notları (arşiv)

## Faz 2
- Faz 2 yayında (8448387): ilaçlar (`/ilaclar`: günlük/döngülü takvim, Aldım/Atla/+30 dk, uyum %, stok, .ics), kural motoru (`src/conditions/`: types, index, hypothyroid, useRuleCtx), Bugün'de ilaç + kural kartları, yemek eklerken uyarı, Sağlık (`/saglik`: enerji 1–5 + not, tahliller, sonraki tahlil tarihi), Ayarlar'da kahvaltı bekleme 30/45/60. DB `version(2)`. Testler: `lib/meds.test.ts`, `conditions/hypothyroid.test.ts`.

## Faz 3
- Faz 3 yayında (5552f30), telefonda doğrulandı: egzersiz kaydı `/spor` (`screens/Exercise.tsx`; Bugün'deki spor kartından ve Program'dan açılır, alt menüde yok). `lib/exercise.ts`: ~25 aktivite MET tablosu (Compendium yaklaşık), kcal = MET×kg×saat, program maddesi → aktivite eşleştirme + "30 dk" → süre, haftalık özet (150 dk kardiyo + 2 gün direnç). Program günlerinde "✓ Yapıldı". Enerji ≤2 ise hafif tut notu. Ayarlar: "yakılan kaloriyi hedefe ekle" (`profile.exerciseAddBack`, varsayılan kapalı). DB `version(3)` `exercises`, yedeğe eklendi. Test: `lib/exercise.test.ts`.

## Kural spesifikasyonları (uygulandı: src/conditions/)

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
