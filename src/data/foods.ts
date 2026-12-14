import type { Food, FoodUnit } from '../types';

/**
 * Hazır yemek listesi. Değerler genel besin tablolarına dayalı YAKLAŞIK değerlerdir
 * (tarif ve porsiyona göre değişir); uygulamada düzenlenebilir.
 * Satır: [ad, kategori, kcal/100g, protein g/100g, "birim:gram|birim:gram", "etiket,etiket"]
 * Sıvılarda 1 ml ≈ 1 g kabul edilir.
 * Etiketler: kafein, kalsiyum, soya, yuksek-lif, turpgil, tuzlu (+ GL_TAGS: sekerli, rafine-karb)
 */
export const SEED_VERSION = 2;

export const CATEGORIES: Record<string, string> = {
  corba: 'Çorbalar',
  ana: 'Ana yemekler',
  et: 'Et, tavuk, balık',
  pilav: 'Pilav, makarna, hamur işi',
  sokak: 'Fast food ve dışarıda',
  kahvalti: 'Kahvaltılık',
  ekmek: 'Ekmek',
  sut: 'Süt ürünleri',
  icecek: 'İçecekler',
  meyve: 'Meyveler',
  kuruyemis: 'Kuruyemiş',
  sebze: 'Sebze, salata, meze',
  baklagil: 'Baklagiller',
  tatli: 'Tatlı ve atıştırmalık',
  yag: 'Yağ ve şeker',
  ozel: 'Kendi eklediklerim',
};

type Row = [string, string, number, number, string, string?];

const ROWS: Row[] = [
  // Çorbalar
  ['Mercimek çorbası', 'corba', 56, 3.2, 'kase:250|kepçe:100', 'yuksek-lif'],
  ['Ezogelin çorbası', 'corba', 55, 2.5, 'kase:250|kepçe:100', 'yuksek-lif'],
  ['Tarhana çorbası', 'corba', 50, 1.8, 'kase:250|kepçe:100'],
  ['Yayla çorbası', 'corba', 50, 2, 'kase:250|kepçe:100', 'kalsiyum'],
  ['Domates çorbası', 'corba', 45, 1, 'kase:250|kepçe:100'],
  ['Tavuk suyu çorbası', 'corba', 40, 2.5, 'kase:250|kepçe:100'],
  ['İşkembe çorbası', 'corba', 60, 5, 'kase:250'],
  ['Sebze çorbası', 'corba', 35, 1.2, 'kase:250|kepçe:100'],
  ['Mantar çorbası', 'corba', 55, 1.5, 'kase:250|kepçe:100'],
  ['Kelle paça çorbası', 'corba', 70, 6, 'kase:250'],

  // Ana yemekler
  ['Kuru fasulye', 'ana', 115, 6.5, 'porsiyon:250|kepçe:120', 'yuksek-lif'],
  ['Nohut yemeği', 'ana', 120, 6, 'porsiyon:250|kepçe:120', 'yuksek-lif'],
  ['Zeytinyağlı taze fasulye', 'ana', 70, 1.8, 'porsiyon:200'],
  ['Etli taze fasulye', 'ana', 85, 4.5, 'porsiyon:250'],
  ['Bezelye yemeği', 'ana', 80, 4, 'porsiyon:250', 'yuksek-lif'],
  ['Türlü', 'ana', 70, 2, 'porsiyon:250'],
  ['Karnıyarık', 'ana', 130, 5, 'adet:200'],
  ['İmam bayıldı', 'ana', 110, 1.5, 'adet:200'],
  ['Musakka', 'ana', 120, 5, 'porsiyon:250'],
  ['Etli biber dolması', 'ana', 120, 5.5, 'adet:120'],
  ['Zeytinyağlı yaprak sarma', 'ana', 150, 2.5, 'adet:25'],
  ['Etli yaprak sarma', 'ana', 140, 6, 'adet:30'],
  ['Ispanak yemeği', 'ana', 60, 3, 'porsiyon:200'],
  ['Zeytinyağlı pırasa', 'ana', 75, 1.5, 'porsiyon:200'],
  ['Kabak yemeği', 'ana', 55, 1.5, 'porsiyon:200'],
  ['Patates yemeği', 'ana', 95, 2.5, 'porsiyon:250'],
  ['Etli patates yemeği', 'ana', 110, 5, 'porsiyon:250'],
  ['Mantı (yoğurtlu)', 'ana', 170, 7, 'porsiyon:300', 'kalsiyum'],
  ['Kıymalı makarna', 'ana', 170, 8, 'porsiyon:300'],
  ['Tavuk sote', 'ana', 140, 15, 'porsiyon:200'],
  ['Et sote', 'ana', 180, 18, 'porsiyon:200'],
  ['Tas kebabı', 'ana', 150, 14, 'porsiyon:250'],
  ['Hünkar beğendi', 'ana', 160, 9, 'porsiyon:300'],
  ['Menemen', 'ana', 110, 6, 'porsiyon:200'],
  ['İzmir köfte', 'ana', 140, 8, 'porsiyon:300'],
  ['Ekşili sulu köfte', 'ana', 100, 6, 'porsiyon:300'],
  ['Mücver', 'ana', 160, 6, 'adet:50'],
  ['Tavuklu pilav', 'ana', 170, 9, 'porsiyon:250'],

  // Et, tavuk, balık
  ['Izgara köfte', 'et', 250, 17, 'adet:40|porsiyon:160'],
  ['Tavuk göğsü (ızgara)', 'et', 165, 31, 'porsiyon:150'],
  ['Tavuk but (fırın, derili)', 'et', 210, 24, 'adet:150'],
  ['Tavuk kanat', 'et', 230, 20, 'adet:35'],
  ['Hindi göğsü (ızgara)', 'et', 135, 30, 'porsiyon:150'],
  ['Dana kuşbaşı (pişmiş)', 'et', 220, 28, 'porsiyon:150'],
  ['Kıyma (pişmiş, orta yağlı)', 'et', 250, 26, 'yemek kaşığı:15|porsiyon:100'],
  ['Biftek', 'et', 230, 27, 'porsiyon:180'],
  ['Kuzu pirzola', 'et', 290, 24, 'adet:60'],
  ['Ciğer tava', 'et', 200, 26, 'porsiyon:150'],
  ['Levrek/çipura ızgara', 'et', 140, 24, 'porsiyon:200'],
  ['Somon (fırın)', 'et', 200, 22, 'porsiyon:150'],
  ['Hamsi tava', 'et', 260, 18, 'porsiyon:150'],
  ['Ton balığı (konserve, süzülmüş)', 'et', 130, 28, 'kutu:80|yemek kaşığı:15'],

  // Pilav, makarna, hamur işi
  ['Pirinç pilavı', 'pilav', 160, 3, 'porsiyon:180|yemek kaşığı:20'],
  ['Bulgur pilavı', 'pilav', 130, 3.5, 'porsiyon:180|yemek kaşığı:20', 'yuksek-lif'],
  ['Makarna (haşlanmış, sade)', 'pilav', 158, 5.8, 'porsiyon:200'],
  ['Erişte', 'pilav', 160, 5, 'porsiyon:200'],
  ['Kısır', 'pilav', 150, 3.5, 'porsiyon:150|yemek kaşığı:20', 'yuksek-lif'],
  ['Patates püresi', 'pilav', 100, 2, 'porsiyon:200'],
  ['Haşlanmış patates', 'pilav', 87, 2, 'adet:150'],
  ['Su böreği', 'pilav', 270, 10, 'dilim:150', 'kalsiyum'],
  ['Sigara böreği', 'pilav', 300, 9, 'adet:30'],
  ['Kol böreği (peynirli)', 'pilav', 310, 9, 'dilim:100'],
  ['Gözleme (peynirli)', 'pilav', 250, 10, 'adet:250'],
  ['Poğaça (peynirli)', 'pilav', 350, 8, 'adet:80'],
  ['Açma', 'pilav', 380, 7, 'adet:80'],
  ['Simit', 'pilav', 290, 9, 'adet:100|yarım:50'],

  // Fast food ve dışarıda
  ['Lahmacun', 'sokak', 230, 10, 'adet:120'],
  ['Kıymalı pide', 'sokak', 250, 11, 'adet:300|dilim:75'],
  ['Kaşarlı pide', 'sokak', 280, 12, 'adet:300|dilim:75'],
  ['Adana kebap', 'sokak', 280, 17, 'şiş:100|porsiyon:200'],
  ['Urfa kebap', 'sokak', 260, 18, 'şiş:100|porsiyon:200'],
  ['İskender', 'sokak', 200, 10, 'porsiyon:350'],
  ['Tavuk döner', 'sokak', 200, 18, 'porsiyon:150'],
  ['Et döner', 'sokak', 250, 18, 'porsiyon:150'],
  ['Tavuk döner dürüm', 'sokak', 220, 12, 'adet:250'],
  ['Et döner dürüm', 'sokak', 240, 12, 'adet:250'],
  ['Çiğ köfte (etsiz)', 'sokak', 150, 4, 'adet:30'],
  ['Çiğ köfte dürüm', 'sokak', 190, 5, 'adet:250'],
  ['Köfte ekmek', 'sokak', 240, 12, 'adet:300'],
  ['Hamburger', 'sokak', 250, 13, 'adet:220'],
  ['Pizza', 'sokak', 270, 11, 'dilim:100'],
  ['Patates kızartması', 'sokak', 312, 3.4, 'porsiyon:120|küçük porsiyon:80'],
  ['Kumpir', 'sokak', 160, 5, 'adet:450'],
  ['Kaşarlı tost', 'sokak', 280, 12, 'adet:120', 'kalsiyum'],
  ['Karışık tost', 'sokak', 270, 13, 'adet:150', 'kalsiyum,tuzlu'],

  // Kahvaltılık
  ['Haşlanmış yumurta', 'kahvalti', 155, 13, 'adet:55'],
  ['Sahanda yumurta', 'kahvalti', 195, 13.5, 'adet:60'],
  ['Omlet (2 yumurta)', 'kahvalti', 155, 11, 'adet:120'],
  ['Beyaz peynir (tam yağlı)', 'kahvalti', 280, 17, 'dilim:30|kibrit kutusu:30', 'kalsiyum,tuzlu'],
  ['Beyaz peynir (light)', 'kahvalti', 180, 18, 'dilim:30', 'kalsiyum,tuzlu'],
  ['Kaşar peyniri', 'kahvalti', 380, 26, 'dilim:20', 'kalsiyum'],
  ['Lor peyniri', 'kahvalti', 100, 12, 'yemek kaşığı:20', 'kalsiyum'],
  ['Tulum peyniri', 'kahvalti', 350, 22, 'yemek kaşığı:15', 'kalsiyum,tuzlu'],
  ['Labne', 'kahvalti', 240, 7, 'yemek kaşığı:20', 'kalsiyum'],
  ['Siyah zeytin', 'kahvalti', 260, 2, 'adet:4', 'tuzlu'],
  ['Yeşil zeytin', 'kahvalti', 145, 1, 'adet:4', 'tuzlu'],
  ['Bal', 'kahvalti', 304, 0.3, 'yemek kaşığı:20|tatlı kaşığı:10|çay kaşığı:7'],
  ['Reçel', 'kahvalti', 250, 0.4, 'yemek kaşığı:20|tatlı kaşığı:10'],
  ['Tahin', 'kahvalti', 600, 17, 'yemek kaşığı:15'],
  ['Pekmez', 'kahvalti', 290, 1, 'yemek kaşığı:20'],
  ['Kakaolu fındık kreması', 'kahvalti', 540, 6, 'yemek kaşığı:20|tatlı kaşığı:10'],
  ['Fıstık ezmesi', 'kahvalti', 590, 25, 'yemek kaşığı:16|tatlı kaşığı:8'],
  ['Kaymak', 'kahvalti', 500, 3, 'yemek kaşığı:15'],
  ['Sucuk', 'kahvalti', 450, 20, 'dilim:10', 'tuzlu'],
  ['Pastırma', 'kahvalti', 250, 30, 'dilim:8', 'tuzlu'],
  ['Hindi füme', 'kahvalti', 110, 18, 'dilim:10', 'tuzlu'],
  ['Salam', 'kahvalti', 300, 13, 'dilim:10', 'tuzlu'],
  ['Domates', 'kahvalti', 18, 0.9, 'adet:120|dilim:20'],
  ['Salatalık', 'kahvalti', 15, 0.7, 'adet:150'],
  ['Yeşil biber', 'kahvalti', 20, 0.9, 'adet:15'],
  ['Yulaf ezmesi', 'kahvalti', 380, 13, 'kase:40|yemek kaşığı:10', 'yuksek-lif'],
  ['Mısır gevreği', 'kahvalti', 380, 7, 'kase:30'],
  ['Granola', 'kahvalti', 470, 10, 'kase:50|yemek kaşığı:12', 'yuksek-lif'],
  ['Müsli', 'kahvalti', 360, 10, 'kase:50', 'yuksek-lif'],

  // Ekmek
  ['Beyaz ekmek', 'ekmek', 265, 9, 'dilim:30|çeyrek ekmek:60'],
  ['Tam buğday ekmeği', 'ekmek', 240, 10, 'dilim:30', 'yuksek-lif'],
  ['Kepekli ekmek', 'ekmek', 230, 9, 'dilim:30', 'yuksek-lif'],
  ['Çavdar ekmeği', 'ekmek', 250, 8.5, 'dilim:30', 'yuksek-lif'],
  ['Lavaş', 'ekmek', 280, 9, 'adet:70'],
  ['Bazlama', 'ekmek', 260, 8, 'adet:150|yarım:75'],
  ['Pide ekmeği', 'ekmek', 270, 9, 'dilim:50'],
  ['Galeta', 'ekmek', 400, 12, 'adet:10'],
  ['Kraker', 'ekmek', 450, 9, 'adet:5|paket:40', 'tuzlu'],

  // Süt ürünleri
  ['Süt (tam yağlı)', 'sut', 61, 3.2, 'su bardağı:200|çay bardağı:100', 'kalsiyum'],
  ['Süt (yarım yağlı)', 'sut', 46, 3.3, 'su bardağı:200|çay bardağı:100', 'kalsiyum'],
  ['Yoğurt (tam yağlı)', 'sut', 61, 3.5, 'kase:150|yemek kaşığı:30', 'kalsiyum'],
  ['Yoğurt (light)', 'sut', 40, 4, 'kase:150|yemek kaşığı:30', 'kalsiyum'],
  ['Süzme yoğurt', 'sut', 75, 9, 'kase:150|yemek kaşığı:30', 'kalsiyum'],
  ['Ayran', 'sut', 36, 1.7, 'bardak:200|kutu:300', 'kalsiyum,tuzlu'],
  ['Kefir', 'sut', 55, 3.3, 'su bardağı:200', 'kalsiyum'],
  ['Soya sütü', 'sut', 33, 3.3, 'su bardağı:200', 'soya'],

  // İçecekler
  ['Çay (şekersiz)', 'icecek', 1, 0, 'çay bardağı:100|kupa:250', 'kafein'],
  ['Türk kahvesi (şekersiz)', 'icecek', 5, 0.3, 'fincan:65', 'kafein'],
  ['Türk kahvesi (orta şekerli)', 'icecek', 15, 0.3, 'fincan:65', 'kafein'],
  ['Filtre kahve (sade)', 'icecek', 2, 0.1, 'kupa:240', 'kafein'],
  ['Latte', 'icecek', 55, 3, 'orta boy:350|küçük boy:250', 'kafein,kalsiyum'],
  ['Hazır kahve 3ü1 arada', 'icecek', 420, 3, 'paket:18', 'kafein'],
  ['Kola', 'icecek', 42, 0, 'kutu:330|su bardağı:200', 'kafein'],
  ['Kola (şekersiz)', 'icecek', 0.3, 0, 'kutu:330|su bardağı:200', 'kafein'],
  ['Meyve suyu (paket)', 'icecek', 45, 0.5, 'su bardağı:200|kutu:200'],
  ['Portakal suyu (taze)', 'icecek', 45, 0.7, 'su bardağı:200'],
  ['Maden suyu', 'icecek', 0, 0, 'şişe:200'],
  ['Limonata', 'icecek', 45, 0, 'su bardağı:200'],
  ['Salep', 'icecek', 90, 3, 'bardak:200', 'kalsiyum'],
  ['Sıcak çikolata', 'icecek', 80, 3, 'kupa:250', 'kalsiyum'],
  ['Bira', 'icecek', 43, 0.5, 'kutu (50cl):500|bardak:330'],
  ['Şarap', 'icecek', 85, 0.1, 'kadeh:150'],
  ['Rakı', 'icecek', 250, 0, 'tek:40|duble:80'],

  // Meyveler
  ['Elma', 'meyve', 52, 0.3, 'adet:180'],
  ['Muz', 'meyve', 89, 1.1, 'adet:120'],
  ['Portakal', 'meyve', 47, 0.9, 'adet:180'],
  ['Mandalina', 'meyve', 53, 0.8, 'adet:80'],
  ['Armut', 'meyve', 57, 0.4, 'adet:180'],
  ['Çilek', 'meyve', 32, 0.7, 'kase:150|adet:12'],
  ['Karpuz', 'meyve', 30, 0.6, 'dilim:300'],
  ['Kavun', 'meyve', 34, 0.8, 'dilim:200'],
  ['Üzüm', 'meyve', 69, 0.7, 'kase:150|salkım:150'],
  ['Kiraz', 'meyve', 63, 1, 'avuç:100'],
  ['Şeftali', 'meyve', 39, 0.9, 'adet:150'],
  ['Kayısı', 'meyve', 48, 1.4, 'adet:40'],
  ['İncir', 'meyve', 74, 0.8, 'adet:50'],
  ['Nar', 'meyve', 83, 1.7, 'adet:150|kase:100'],
  ['Kivi', 'meyve', 61, 1.1, 'adet:75'],
  ['Erik', 'meyve', 46, 0.7, 'adet:30'],
  ['Ayva', 'meyve', 57, 0.4, 'adet:200'],
  ['Greyfurt', 'meyve', 42, 0.8, 'yarım:130'],
  ['Hurma', 'meyve', 280, 2.5, 'adet:10'],
  ['Kuru kayısı', 'meyve', 240, 3.4, 'adet:8', 'yuksek-lif'],
  ['Kuru üzüm', 'meyve', 300, 3, 'yemek kaşığı:15'],
  ['Kuru incir', 'meyve', 250, 3.3, 'adet:20', 'yuksek-lif'],

  // Kuruyemiş
  ['Fındık', 'kuruyemis', 630, 15, 'avuç:30|adet:1.5'],
  ['Ceviz içi', 'kuruyemis', 650, 15, 'avuç:30|bütün iç:8'],
  ['Badem', 'kuruyemis', 580, 21, 'avuç:30|adet:1.2'],
  ['Antep fıstığı', 'kuruyemis', 560, 20, 'avuç:30'],
  ['Yer fıstığı', 'kuruyemis', 570, 26, 'avuç:30'],
  ['Kaju', 'kuruyemis', 550, 18, 'avuç:30'],
  ['Ay çekirdeği (iç)', 'kuruyemis', 580, 21, 'avuç:30'],
  ['Kabak çekirdeği (iç)', 'kuruyemis', 560, 30, 'avuç:30'],
  ['Leblebi', 'kuruyemis', 360, 19, 'avuç:30', 'yuksek-lif'],

  // Sebze, salata, meze
  ['Çoban salata', 'sebze', 60, 1, 'porsiyon:200'],
  ['Mevsim salata (yağlı)', 'sebze', 70, 1.2, 'porsiyon:200'],
  ['Yeşil salata (yağsız)', 'sebze', 17, 1.3, 'porsiyon:150'],
  ['Haşlanmış brokoli', 'sebze', 35, 2.4, 'porsiyon:150', 'turpgil,yuksek-lif'],
  ['Haşlanmış karnabahar', 'sebze', 23, 1.8, 'porsiyon:150', 'turpgil'],
  ['Haşlanmış lahana', 'sebze', 23, 1.3, 'porsiyon:150', 'turpgil'],
  ['Havuç', 'sebze', 41, 0.9, 'adet:70'],
  ['Haşlanmış mısır', 'sebze', 96, 3.4, 'adet:200'],
  ['Mantar sote', 'sebze', 60, 3, 'porsiyon:150'],
  ['Közlenmiş patlıcan salatası', 'sebze', 90, 2, 'porsiyon:150|yemek kaşığı:30'],
  ['Cacık', 'sebze', 45, 2.5, 'kase:200', 'kalsiyum'],
  ['Haydari', 'sebze', 120, 6, 'yemek kaşığı:30', 'kalsiyum'],
  ['Humus', 'sebze', 170, 8, 'yemek kaşığı:30', 'yuksek-lif'],
  ['Acılı ezme', 'sebze', 60, 1, 'yemek kaşığı:30'],
  ['Turşu', 'sebze', 15, 0.5, 'porsiyon:100', 'tuzlu'],
  ['Fasulye piyazı', 'sebze', 130, 6, 'porsiyon:200', 'yuksek-lif'],

  // Baklagiller
  ['Haşlanmış nohut', 'baklagil', 164, 8.9, 'kase:160|yemek kaşığı:15', 'yuksek-lif'],
  ['Haşlanmış yeşil mercimek', 'baklagil', 116, 9, 'kase:200', 'yuksek-lif'],
  ['Haşlanmış barbunya', 'baklagil', 127, 8.7, 'kase:180', 'yuksek-lif'],
  ['Tofu', 'baklagil', 76, 8, 'porsiyon:100', 'soya'],

  // Tatlı ve atıştırmalık
  ['Baklava', 'tatli', 430, 6, 'adet:40'],
  ['Künefe', 'tatli', 350, 7, 'porsiyon:150'],
  ['Sütlaç', 'tatli', 130, 3.5, 'kase:200', 'kalsiyum'],
  ['Kazandibi', 'tatli', 150, 4, 'porsiyon:150', 'kalsiyum'],
  ['Muhallebi', 'tatli', 120, 3.5, 'kase:150', 'kalsiyum'],
  ['Revani', 'tatli', 330, 4, 'dilim:80'],
  ['Şekerpare', 'tatli', 380, 4, 'adet:40'],
  ['Lokum', 'tatli', 350, 0.2, 'adet:12'],
  ['Tahin helvası', 'tatli', 520, 12, 'dilim:40|yemek kaşığı:20'],
  ['İrmik helvası', 'tatli', 350, 4, 'porsiyon:100'],
  ['Aşure', 'tatli', 130, 3, 'kase:200'],
  ['Dondurma', 'tatli', 200, 3.5, 'top:50'],
  ['Sütlü çikolata', 'tatli', 535, 7.7, 'kare:6|tablet:80'],
  ['Bitter çikolata (%70)', 'tatli', 600, 8, 'kare:6|tablet:80'],
  ['Gofret', 'tatli', 520, 6, 'adet:35'],
  ['Bisküvi', 'tatli', 460, 7, 'adet:8'],
  ['Kurabiye', 'tatli', 480, 6, 'adet:20'],
  ['Kek', 'tatli', 380, 6, 'dilim:60'],
  ['Yaş pasta', 'tatli', 350, 5, 'dilim:120'],
  ['Profiterol', 'tatli', 300, 5, 'porsiyon:150'],
  ['Cips', 'tatli', 540, 6.5, 'avuç:20|büyük paket:110', 'tuzlu'],
  ['Patlamış mısır', 'tatli', 400, 10, 'kase:25'],

  // Yağ ve şeker
  ['Zeytinyağı', 'yag', 884, 0, 'yemek kaşığı:13|tatlı kaşığı:7|çay kaşığı:4.5'],
  ['Ayçiçek yağı', 'yag', 884, 0, 'yemek kaşığı:13|tatlı kaşığı:7'],
  ['Tereyağı', 'yag', 717, 0.9, 'yemek kaşığı:13|çay kaşığı:5'],
  ['Toz şeker', 'yag', 400, 0, 'çay kaşığı:5|küp şeker:3'],
];

/**
 * Glisemik yük etiketleri (PMOS profili kullanır). Ayrı tutuldu: SEED_VERSION artınca
 * telefondaki mevcut hazır yemeklere de eklenir (ensureSeed etiketleri birleştirir).
 */
const SEKERLI = [
  'Baklava', 'Künefe', 'Sütlaç', 'Kazandibi', 'Muhallebi', 'Revani', 'Şekerpare', 'Lokum', 'Tahin helvası', 'İrmik helvası',
  'Aşure', 'Dondurma', 'Sütlü çikolata', 'Gofret', 'Bisküvi', 'Kurabiye', 'Kek', 'Yaş pasta', 'Profiterol', 'Bal', 'Reçel',
  'Pekmez', 'Kakaolu fındık kreması', 'Türk kahvesi (orta şekerli)', 'Hazır kahve 3ü1 arada', 'Kola', 'Meyve suyu (paket)',
  'Limonata', 'Salep', 'Sıcak çikolata', 'Toz şeker', 'Mısır gevreği', 'Hurma', 'Kuru üzüm',
];
const RAFINE = [
  'Pirinç pilavı', 'Makarna (haşlanmış, sade)', 'Erişte', 'Patates püresi', 'Su böreği', 'Sigara böreği', 'Kol böreği (peynirli)',
  'Gözleme (peynirli)', 'Poğaça (peynirli)', 'Açma', 'Simit', 'Lahmacun', 'Kıymalı pide', 'Kaşarlı pide', 'İskender', 'Köfte ekmek',
  'Hamburger', 'Pizza', 'Patates kızartması', 'Kumpir', 'Kaşarlı tost', 'Karışık tost', 'Tavuk döner dürüm', 'Et döner dürüm',
  'Beyaz ekmek', 'Lavaş', 'Bazlama', 'Pide ekmeği', 'Galeta', 'Kraker', 'Cips', 'Mısır gevreği',
];
export const GL_TAGS: Record<string, string[]> = {};
for (const n of SEKERLI) (GL_TAGS[n] ??= []).push('sekerli');
for (const n of RAFINE) (GL_TAGS[n] ??= []).push('rafine-karb');

function parseUnits(s: string): FoodUnit[] {
  return s.split('|').map((part) => {
    const i = part.lastIndexOf(':');
    return { name: part.slice(0, i), grams: Number(part.slice(i + 1)) };
  });
}

export const SEED_FOODS: Food[] = ROWS.map(([name, category, kcal100, protein100, units, tags]) => ({
  name,
  category,
  kcal100,
  protein100,
  units: [...parseUnits(units), { name: 'gram', grams: 1 }],
  tags: [...(tags ? tags.split(',') : []), ...(GL_TAGS[name] ?? [])],
  favorite: 0,
  custom: 0,
}));
