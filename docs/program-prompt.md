# Diyet + spor programı oluşturma (ayrı Claude oturumu)

Kullanım: aşağıdaki metni yeni bir Claude sohbetine yapıştır, `[...]` yerlerini doldur ve gönder. Gelen cevabın **tamamını** kopyala, telefonda Kilo Takip → Bugün → "Programın / Program ›" → "Program yükle" alanına yapıştır, ardından Kaydet'e bas. Uygulama JSON'u kendisi bulur; açıklama metni ya da ```json bloğu sorun olmaz.

Kişi kodları: Yavuz → `yavuz`, Kardelen → `kardelen`. Yanlış kişinin programı telefona kaydedilmez.

---

```
Benim için kişisel bir beslenme ve egzersiz programı hazırla. Bilgilerim:

- Kişi kodu: [yavuz | kardelen]
- Cinsiyet, yaş: [...]
- Boy (cm), şu anki kilo (kg), hedef kilo (kg): [...]
- Günlük hareket: [masa başı / hafif / orta / çok aktif], iş ve günlük rutin: [...]
- Sağlık durumu ve ilaçlar (saatleriyle): [ör. hipotiroidi, Euthyrox 75 mcg sabah 07:00 aç karnına / PMOS, Diane-35 + Ocean Polisitol]
- Doktorun verdiği değerler varsa (kalori, protein vb.): [...]
- Sevmediğim / yemediğim yiyecekler, alerjiler: [...]
- Öğün düzeni (kaç öğün, saatler, işte yemek imkânı): [...]
- Spor geçmişi ve imkânlar (salon, ev, ekipman, haftada kaç gün, kaç dakika): [...]
- Sakatlık / ağrı / kısıtlar: [...]
- Hedefim ve önceliklerim: [...]

Kurallar:
- Türk mutfağından, evde kolay bulunan yiyecekler kullan; porsiyonları kase, dilim, adet, yemek kaşığı, su bardağı gibi birimlerle yaz.
- Kalori açığı makul olsun (yaklaşık 0,5 kg/hafta); kadınlarda 1200, erkeklerde 1500 kcal'nin altına inme.
- Sağlık durumum ve ilaçlarımla ilgili zamanlama/etkileşim konularını dikkate al, ama tıbbi karar verme; doz ve tedavi konularında "doktorunla konuş" de.
- Egzersizi kademeli artır; kısıtlarıma uy.

Çıktı: SADECE aşağıdaki şemaya uyan tek bir JSON nesnesi ver, başka metin ekleme. Tüm metinler Türkçe olsun.

{
  "version": 1,
  "person": "yavuz" | "kardelen",
  "createdAt": "YYYY-MM-DD",
  "summary": "2-3 cümlelik özet: hedef, yaklaşım, beklenen hız",
  "targets": { "kcal": sayı, "proteinG": sayı, "waterMl": sayı },
  "diet": {
    "principles": ["kısa ilke", "..."],
    "meals": [
      { "meal": "breakfast", "options": ["seçenek 1: içerik + porsiyon + yaklaşık kcal", "seçenek 2", "seçenek 3"] },
      { "meal": "lunch", "options": ["..."] },
      { "meal": "dinner", "options": ["..."] },
      { "meal": "snack", "options": ["..."] }
    ],
    "avoid": ["kaçınılacak/azaltılacak şey", "..."],
    "notes": ["ilaç zamanlaması, su, dışarıda yemek gibi notlar"]
  },
  "exercise": {
    "week": [
      { "day": "Pazartesi", "title": "kısa başlık", "items": [{ "name": "hareket", "detail": "set x tekrar / süre / tempo" }] }
    ],
    "notes": ["ısınma, ilerleme, dinlenme notları"]
  },
  "warnings": ["dikkat edilmesi gerekenler, doktora danışılacak konular"]
}

Şema notları:
- "meal" değerleri yalnızca: breakfast, lunch, dinner, snack. Her öğün için 2-4 seçenek.
- "day" değerleri yalnızca: Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar. Dinlenme günlerini listeye koymayabilirsin ya da "items": [] ile "title": "Dinlenme" yaz.
- "targets" isteğe bağlı; yazarsan uygulama bunları günlük hedef olarak önerir.
```
