export interface Card {
  id: string
  name: string
  emoji: string
  bg: string
  categoryId: string
  /** Tüm destedeki sıra: board kartları kategori kategori gruplu dizilsin diye. */
  order: number
}

export interface Category {
  id: string
  name: string
  icon: string
  bg: string
  cards: Card[]
}

export interface AvatarOption {
  id: string
  emoji: string
  label: string
  /** Fotoğraflı avatar (veritabanından data URL). Yoksa emoji gösterilir. */
  image?: string
}

/** Board'daki en fazla kart (8x3). Kategori daha azsa board küçülür. */
export const BOARD_SIZE = 24

type Item = [name: string, emoji: string]

const RAW: Array<{ id: string; name: string; icon: string; bg: string; items: Item[] }> = [
  {
    id: 'yilbasi',
    name: 'Yılbaşı',
    icon: '🎄',
    bg: '#fee2e2',
    items: [
      ['Noel Baba', '🎅'], ['Noel Anne', '🤶'], ['Kardan Adam', '⛄'], ['Elf', '🧝'],
      ['Melek', '👼'], ['Ren Geyiği', '🦌'], ['Yılbaşı Ağacı', '🎄'], ['Hediye', '🎁'],
      ['Havai Fişek', '🎆'], ['Maytap', '🎇'], ['Çan', '🔔'], ['Mum', '🕯️'],
      ['Kurdele', '🎀'], ['Yılbaşı Çorabı', '🧦'], ['Kar Tanesi', '❄️'], ['Kızak', '🛷'],
      ['Şampanya', '🍾'], ['Kurabiye', '🍪'], ['Hindi', '🦃'], ['Mandalina', '🍊'],
      ['Kestane', '🌰'], ['Konfeti', '🎊'], ['Gece Yarısı', '🕛'], ['Eldiven', '🧤'],
      ['Atkı', '🧣'], ['Kutup Ayısı', '🐻‍❄️'], ['Penguen', '🐧'], ['Piyango Bileti', '🎫'],
      ['Sıcak Çikolata', '🍫'], ['Şömine', '🧱'], ['Şarap', '🍷'],
    ],
  },
  {
    id: 'hayvanlar',
    name: 'Hayvanlar Âlemi',
    icon: '🐱',
    bg: '#fef3c7',
    items: [
      ['Tavuk', '🐔'], ['Baykuş', '🦉'], ['Koyun', '🐑'], ['Rakun', '🦝'],
      ['Yılan', '🐍'], ['Timsah', '🐊'], ['Kedi', '🐱'], ['Arı', '🐝'],
      ['Tavşan', '🐰'], ['Aslan', '🦁'], ['Koala', '🐨'], ['Kurbağa', '🐸'],
      ['Zürafa', '🦒'], ['Yunus', '🐬'], ['Tavus Kuşu', '🦚'], ['Denizanası', '🪼'],
      ['At', '🐴'], ['Flamingo', '🦩'], ['Papağan', '🦜'], ['Ahtapot', '🐙'],
      ['Goril', '🦍'], ['Kelebek', '🦋'], ['Deve', '🐫'], ['Domuz', '🐷'],
      ['Fil', '🐘'], ['Penguen', '🐧'], ['Kaplumbağa', '🐢'], ['Köpek', '🐶'],
      ['İnek', '🐮'], ['Ayı', '🐻'], ['Kanguru', '🦘'], ['Balina', '🐳'],
      ['Köpekbalığı', '🦈'], ['Zebra', '🦓'], ['Kirpi', '🦔'], ['Tilki', '🦊'],
      ['Maymun', '🐒'], ['Su Aygırı', '🦛'], ['Gergedan', '🦏'], ['Kartal', '🦅'],
    ],
  },
  {
    id: 'spor',
    name: 'Spor',
    icon: '⚽',
    bg: '#dcfce7',
    items: [
      ['Ragbi', '🏉'], ['Altın Madalya', '🥇'], ['Bilardo', '🎱'], ['Halter', '🏋️'],
      ['Buz Pateni', '⛸️'], ['Futbol', '⚽'], ['Karate', '🥋'], ['Basketbol', '🏀'],
      ['Boks', '🥊'], ['Okçuluk', '🏹'], ['Binicilik', '🏇'], ['Satranç', '♟️'],
      ['Sörf', '🏄'], ['Şampiyonluk Kupası', '🏆'], ['Badminton', '🏸'], ['Voleybol', '🏐'],
      ['Tırmanış', '🧗'], ['Masa Tenisi', '🏓'], ['Tenis', '🎾'], ['Dart', '🎯'],
      ['Kayak', '🎿'], ['Yüzme', '🏊'], ['Eskrim', '🤺'], ['Bowling', '🎳'],
      ['Golf', '⛳'], ['Beyzbol', '⚾'], ['Buz Hokeyi', '🏒'], ['Jimnastik', '🤸'],
      ['Güreş', '🤼'], ['Snowboard', '🏂'], ['Kriket', '🏏'], ['Bisiklet Yarışı', '🚴'],
      ['Balık Tutma', '🎣'], ['Paten', '🛼'],
    ],
  },
  {
    id: 'oyuncaklar',
    name: 'Oyuncaklar',
    icon: '🦆',
    bg: '#fce7f3',
    items: [
      ['Yoyo', '🪀'], ['Matruşka', '🪆'], ['Balonlar', '🎈'], ['Oyuncak Ayı', '🧸'],
      ['Kaykay', '🛹'], ['Scooter', '🛴'], ['Kaydırak', '🛝'], ['Oyuncak Tren', '🚂'],
      ['Frizbi', '🥏'], ['Zar', '🎲'], ['Boya Kalemleri', '🖍️'], ['Oyun Kolu', '🎮'],
      ['Atlıkarınca', '🎠'], ['Oyuncak Robot', '🤖'], ['Köpük Baloncuğu', '🫧'], ['İskambil', '🃏'],
      ['Pinyata', '🪅'], ['Yapboz', '🧩'], ['Kumdan Kale', '🏰'],
      ['Lastik Ördek', '🦆'], ['Uçurtma', '🪁'], ['Sihirli Değnek', '🪄'], ['Kum Kovası', '🪣'],
      ['Oyuncak Araba', '🚙'],
      ['Satranç', '♟️'], ['Basketbol Topu', '🏀'], ['Su Tabancası', '🔫'], ['Bomerang', '🪃'],
      ['Atari', '🕹️'], ['Slime', '🟢'],
    ],
  },
  {
    id: 'masallar',
    name: 'Masallar ve Efsaneler',
    icon: '🧞',
    bg: '#ede9fe',
    items: [
      ['Fasulye Sırığı', '🌱'], ['Kötü Kurt', '🐺'], ['Medusa', '🗿'], ['Trol', '🧌'],
      ['Peri', '🧚'], ['Taştaki Kılıç', '🗡️'], ['Rapunzel', '👸'], ['Cam Ayakkabı', '👠'],
      ['Cin', '🧞'], ['Kurbağa Prens', '🤴'], ['Cadı', '🧙‍♀️'], ['Üç Küçük Domuz', '🐖'],
      ['Sihirli Lamba', '🪔'], ['Tepegöz', '👁️'], ['Zehirli Elma', '🍎'], ['Sihirli Ayna', '🪞'],
      ['Robin Hood', '🪶'], ['Deniz Kızı', '🧜‍♀️'], ['Anka Kuşu', '🐦‍🔥'], ['Ejderha', '🐉'],
      ['Baba Yaga', '🧹'], ['Truva Atı', '🐎'], ['Tek Boynuzlu At', '🦄'], ['Vampir', '🧛'],
      ['Külkedisi', '👗'], ['Dev', '👹'], ['Büyücü', '🧙'],
      ['Prens', '👑'], ['Pinokyo', '🪵'], ['Zombi', '🧟'], ['Zeus', '⚡'],
      ['Poseidon', '🔱'], ['Herkül', '💪'], ['Şato', '🏰'],
      ['Şirin Baba', '👴'], ['Alaaddin', '👳'], ['Keloğlan', '👦'],
    ],
  },
  {
    id: 'sinema',
    name: 'Sinema',
    icon: '🎬',
    bg: '#ffedd5',
    items: [
      ['Hazine Sandığı', '💰'], ['Kötü Adam', '🦹'], ['Samuray', '⚔️'], ['Hayalet', '👻'],
      ['Sinema Bileti', '🎟️'], ['Kovboy', '🤠'], ['UFO', '🛸'], ['Zombi', '🧟'],
      ['Korsan', '🏴‍☠️'], ['Şövalye', '🛡️'], ['Dinozor', '🦖'], ['Patlamış Mısır', '🍿'],
      ['Zaman Makinesi', '⏳'], ['Süper Kahraman', '🦸‍♀️'], ['3D Gözlük', '🕶️'], ['Işın Tabancası', '🔫'],
      ['Film Kamerası', '🎥'], ['Kristal Küre', '🔮'], ['Uzaylı', '👽'], ['Hazine Haritası', '🗺️'],
      ['Canavar', '👾'], ['Dev Goril', '🏙️'], ['Titanik', '🚢'], ['Gizli Ajan', '🕵️'],
      ['Oscar Ödülü', '🏆'], ['Harry Potter', '⚡'], ['Spider-Man', '🕷️'],
    ],
  },
  {
    id: 'meyve-sebze',
    name: 'Meyve ve Sebze',
    icon: '🍎',
    bg: '#ecfccb',
    items: [
      ['Kavun', '🍈'], ['Acı Biber', '🌶️'], ['Kivi', '🥝'], ['Patates', '🥔'],
      ['Dolmalık Biber', '🫑'], ['Bezelye', '🫛'], ['Marul', '🥬'], ['Brokoli', '🥦'],
      ['Şeftali', '🍑'], ['Ananas', '🍍'], ['Havuç', '🥕'], ['Fasulye', '🫘'],
      ['Bal Kabağı', '🎃'], ['Üzüm', '🍇'], ['Sarımsak', '🧄'], ['Mango', '🥭'],
      ['Salatalık', '🥒'], ['Mısır', '🌽'], ['Armut', '🍐'], ['Soğan', '🧅'],
      ['Limon', '🍋'], ['Patlıcan', '🍆'], ['Çilek', '🍓'], ['Karpuz', '🍉'],
      ['Muz', '🍌'], ['Kiraz', '🍒'], ['Domates', '🍅'], ['Avokado', '🥑'],
      ['Yaban Mersini', '🫐'], ['Hindistan Cevizi', '🥥'], ['Mantar', '🍄'], ['Yeşil Elma', '🍏'],
    ],
  },
  {
    id: 'film',
    name: 'Film',
    icon: '🎞️',
    bg: '#e0e7ff',
    items: [
      ['Predestination', '🕰️'], ['Inception', '🌀'], ['Sihirbazlar Çetesi', '🎭'], ['Jurassic Park', '🦕'],
      ['Pulp Fiction', '💼'], ['Matrix', '💊'], ['Aslan Kral', '👑'], ['Lord of the Rings', '💍'],
      ['Harry Potter', '⚡'], ['Godfather', '🌹'], ['Karayip Korsanları', '⚓'], ['Forrest Gump', '🏃'],
      ['Kayıp Balık Nemo', '🐠'], ['Interstellar', '🪐'], ['Avengers', '💥'], ['Shrek', '🫏'],
      ['Shawshank Redemption', '⛓️'], ['Avatar', '💙'], ['Dark Knight', '🦇'], ['Oyuncak Hikayesi', '🧑‍🚀'],
      ['Buz Devri', '🦣'], ['Spider-Man', '🦸‍♂️'], ['Titanik', '🚢'], ['Prestij', '🎩'],
    ],
  },
  {
    id: 'tasitlar',
    name: 'Taşıtlar',
    icon: '🚗',
    bg: '#cffafe',
    items: [
      ['Vapur', '⛴️'], ['Minibüs', '🚐'], ['Bisiklet', '🚲'], ['Tren', '🚆'],
      ['Rikşa', '🛺'], ['Kamyon', '🚚'], ['Kızak', '🛷'], ['Yelkenli', '⛵'],
      ['Tramvay', '🚋'], ['Paraşüt', '🪂'], ['Sürat Teknesi', '🚤'], ['Alışveriş Arabası', '🛒'],
      ['Taksi', '🚕'], ['Roket', '🚀'], ['Otobüs', '🚌'], ['Tır', '🚛'],
      ['Kano', '🛶'], ['Uçak', '✈️'], ['Kayık', '🚣'], ['Küçük Uçak', '🛩️'],
      ['Traktör', '🚜'], ['Teleferik', '🚡'], ['Ambulans', '🚑'], ['İtfaiye Aracı', '🚒'],
      ['Polis Arabası', '🚓'], ['Motosiklet', '🏍️'], ['Scooter', '🛵'], ['Helikopter', '🚁'],
      ['Metro', '🚇'], ['Hızlı Tren', '🚄'], ['Yarış Arabası', '🏎️'],
    ],
  },
  {
    id: 'bocekler',
    name: 'Böcekler',
    icon: '🐝',
    bg: '#fef9c3',
    items: [
      ['Tırtıl', '🐛'], ['Kelebek', '🦋'], ['Salyangoz', '🐌'], ['Uğur Böceği', '🐞'],
      ['Karınca', '🐜'], ['Mayıs Böceği', '🪲'], ['Hamamböceği', '🪳'], ['Çekirge', '🦗'],
      ['Örümcek', '🕷️'], ['Örümcek Ağı', '🕸️'], ['Akrep', '🦂'], ['Sivrisinek', '🦟'],
      ['Sinek', '🪰'], ['Solucan', '🪱'], ['Arı', '🐝'], ['Arı Kovanı', '🍯'],
      ['Büyüteç', '🔍'], ['Mikrop', '🦠'],
    ],
  },
  {
    id: 'bayramlar',
    name: 'Bayramlar ve Kutlamalar',
    icon: '🎂',
    bg: '#ffe4e6',
    items: [
      ['Doğum Günü Pastası', '🎂'], ['Kek', '🧁'], ['Pasta Dilimi', '🍰'], ['Parti Patlatıcı', '🎉'],
      ['Parti Şapkası', '🥳'], ['Disko Topu', '🪩'], ['Kadeh', '🥂'], ['Kestane Fişeği', '🧨'],
      ['Düğün', '💒'], ['Gelin', '👰'], ['Damat', '🤵'], ['Çiçek Buketi', '💐'],
      ['Mezuniyet', '🎓'], ['Aşk Mektubu', '💌'], ['Kalpli Hediye', '💝'], ['Şeker', '🍬'],
      ['Lolipop', '🍭'], ['Çikolata', '🍫'], ['Bayram Harçlığı', '💵'], ['Paskalya Yumurtası', '🥚'],
      ['Kırmızı Zarf', '🧧'], ['Kâğıt Fener', '🏮'], ['Türk Bayrağı', '🇹🇷'], ['Japon Bebekleri', '🎎'],
    ],
  },
  {
    id: 'giysiler',
    name: 'Giysiler',
    icon: '👕',
    bg: '#e0f2fe',
    items: [
      ['Tişört', '👕'], ['Kot Pantolon', '👖'], ['Elbise', '👗'], ['Kimono', '👘'],
      ['Bikini', '👙'], ['Mayo', '🩱'], ['Şort', '🩳'], ['Takım Elbise', '👔'],
      ['Mont', '🧥'], ['Önlük', '🥼'], ['Reflektörlü Yelek', '🦺'], ['Sari', '🥻'],
      ['Sandalet', '👡'], ['Çizme', '👢'], ['Spor Ayakkabı', '👟'], ['Kundura', '👞'],
      ['Terlik', '🩴'], ['Bale Ayakkabısı', '🩰'], ['Şapka', '🧢'], ['Hasır Şapka', '👒'],
      ['Gözlük', '👓'], ['El Çantası', '👜'], ['Cüzdan', '👛'], ['Külot', '🩲'],
      ['Baret', '⛑️'], ['Ruj', '💄'],
    ],
  },
  {
    id: 'evde',
    name: 'Evde',
    icon: '🪑',
    bg: '#fef3c7',
    items: [
      ['Sandalye', '🪑'], ['Koltuk', '🛋️'], ['Yatak', '🛏️'], ['Tuvalet', '🚽'],
      ['Küvet', '🛁'], ['Duş', '🚿'], ['Pencere', '🪟'], ['Kapı', '🚪'],
      ['Anahtar', '🔑'], ['Çalar Saat', '⏰'], ['Televizyon', '📺'], ['Telefon', '☎️'],
      ['Bilgisayar', '💻'], ['Sabun', '🧼'], ['Diş Fırçası', '🪥'], ['Tuvalet Kâğıdı', '🧻'],
      ['Sünger', '🧽'], ['Çamaşır Sepeti', '🧺'], ['Saksı Bitkisi', '🪴'], ['Fare Kapanı', '🪤'],
      ['Çekiç', '🔨'], ['Tornavida', '🪛'], ['Testere', '🪚'], ['Merdiven', '🪜'],
      ['Priz', '🔌'], ['Fotoğraf Makinesi', '📷'], ['Tablo', '🖼️'], ['Posta Kutusu', '📫'],
    ],
  },
  {
    id: 'meslekler',
    name: 'Meslekler',
    icon: '👷',
    bg: '#dbeafe',
    items: [
      ['Aşçı', '🧑‍🍳'], ['Polis', '👮'], ['İtfaiyeci', '🧑‍🚒'], ['Doktor', '🧑‍⚕️'],
      ['Öğretmen', '🧑‍🏫'], ['Çiftçi', '🧑‍🌾'], ['Tamirci', '🧑‍🔧'], ['Fabrika İşçisi', '🧑‍🏭'],
      ['Bilim İnsanı', '🧑‍🔬'], ['Yazılımcı', '🧑‍💻'], ['Şarkıcı', '🧑‍🎤'], ['Ressam', '🧑‍🎨'],
      ['Pilot', '🧑‍✈️'], ['Hâkim', '🧑‍⚖️'], ['İnşaat İşçisi', '👷'], ['Muhafız', '💂'],
      ['Ofis Çalışanı', '🧑‍💼'], ['Öğrenci', '🧑‍🎓'], ['Kuaför', '💇'], ['Dalgıç', '🤿'],
      ['Asker', '🪖'], ['Gazeteci', '📰'], ['Bebek Bakıcısı', '🧑‍🍼'], ['Postacı', '📮'],
    ],
  },
  {
    id: 'mutfak',
    name: 'Mutfak Kaosu',
    icon: '🫖',
    bg: '#ffedd5',
    items: [
      ['Çaydanlık', '🫖'], ['Tava', '🍳'], ['Tencere', '🍲'], ['Bıçak', '🔪'],
      ['Çatal Bıçak', '🍴'], ['Tabak', '🍽️'], ['Kaşık', '🥄'], ['Yemek Çubukları', '🥢'],
      ['Kâse', '🥣'], ['Süt', '🥛'], ['Kahve', '☕'], ['Yeşil Çay', '🍵'],
      ['Biberon', '🍼'], ['Buz', '🧊'], ['Tuz', '🧂'], ['Ekmek', '🍞'],
      ['Kruvasan', '🥐'], ['Simit', '🥯'], ['Peynir', '🧀'], ['Pizza', '🍕'],
      ['Hamburger', '🍔'], ['Patates Kızartması', '🍟'], ['Sosisli', '🌭'], ['Taco', '🌮'],
      ['Dürüm', '🥙'], ['Spagetti', '🍝'], ['Suşi', '🍣'], ['Dondurma', '🍦'],
      ['Waffle', '🧇'], ['Pankek', '🥞'], ['Tereyağı', '🧈'], ['Konserve', '🥫'],
    ],
  },
  {
    id: 'muzik',
    name: 'Müzik',
    icon: '🎵',
    bg: '#fae8ff',
    items: [
      ['Gitar', '🎸'], ['Piyano', '🎹'], ['Keman', '🎻'], ['Trompet', '🎺'],
      ['Saksafon', '🎷'], ['Davul', '🥁'], ['Banjo', '🪕'], ['Akordeon', '🪗'],
      ['Flüt', '🪈'], ['Marakas', '🪇'], ['Mikrofon', '🎤'], ['Stüdyo Mikrofonu', '🎙️'],
      ['Kulaklık', '🎧'], ['Nota', '🎵'], ['Notalar', '🎶'], ['Nota Defteri', '🎼'],
      ['CD', '💿'], ['Kaset', '📼'], ['Radyo', '📻'], ['Hoparlör', '🔊'],
      ['Megafon', '📣'], ['Mikser', '🎛️'], ['Rock Eli', '🤘'], ['Dans', '💃'],
    ],
  },
  {
    id: 'sayilar',
    name: 'Sayılar',
    icon: '🔢',
    bg: '#e0e7ff',
    items: [
      ['Sıfır', '0️⃣'], ['Bir', '1️⃣'], ['İki', '2️⃣'], ['Üç', '3️⃣'],
      ['Dört', '4️⃣'], ['Beş', '5️⃣'], ['Altı', '6️⃣'], ['Yedi', '7️⃣'],
      ['Sekiz', '8️⃣'], ['Dokuz', '9️⃣'], ['On', '🔟'], ['Yüz', '💯'],
      ['Artı', '➕'], ['Eksi', '➖'], ['Çarpı', '✖️'], ['Bölü', '➗'],
      ['Eşittir', '🟰'], ['Sonsuz', '♾️'], ['Diyez', '#️⃣'], ['Yıldız İşareti', '*️⃣'],
      ['Abaküs', '🧮'], ['Saat Üç', '🕒'], ['Slot Makinesi', '🎰'], ['Grafik', '📊'],
    ],
  },
  {
    id: 'yerler',
    name: 'Yerler',
    icon: '🗼',
    bg: '#ccfbf1',
    items: [
      ['Eyfel Kulesi', '🗼'], ['Özgürlük Heykeli', '🗽'], ['Japon Kalesi', '🏯'], ['Dönme Dolap', '🎡'],
      ['Hız Treni', '🎢'], ['Sirk', '🎪'], ['Stadyum', '🏟️'], ['Plaj', '🏖️'],
      ['Çöl', '🏜️'], ['Ada', '🏝️'], ['Kamp', '⛺'], ['Karlı Dağ', '🏔️'],
      ['Yanardağ', '🌋'], ['Milli Park', '🏞️'], ['Köprü', '🌉'], ['Fabrika', '🏭'],
      ['Hastane', '🏥'], ['Okul', '🏫'], ['Banka', '🏦'], ['Otel', '🏨'],
      ['Market', '🏪'], ['Postane', '🏤'], ['Kilise', '⛪'], ['Cami', '🕌'],
      ['Tapınak', '🛕'], ['Çeşme', '⛲'], ['Ev', '🏠'], ['Benzinlik', '⛽'],
    ],
  },
  {
    id: 'okul',
    name: 'Okul Hatıraları',
    icon: '✂️',
    bg: '#fef9c3',
    items: [
      ['Makas', '✂️'], ['Kurşun Kalem', '✏️'], ['Tükenmez Kalem', '🖊️'], ['Fırça', '🖌️'],
      ['Cetvel', '📏'], ['Gönye', '📐'], ['Ataş', '📎'], ['Raptiye', '📌'],
      ['Defter', '📓'], ['Kitap', '📕'], ['Kitaplar', '📚'], ['Sırt Çantası', '🎒'],
      ['Not Kâğıdı', '📝'], ['Takvim', '📅'], ['Diploma', '📜'], ['Küre', '🌐'],
      ['Sandviç', '🥪'], ['Meyve Suyu', '🧃'], ['Okul Geçidi', '🚸'], ['Pano', '📋'],
      ['Klasör', '📂'], ['Mektup', '✉️'], ['Tablet', '📱'], ['Kâğıt', '📄'],
      ['Tebeşir', '⚪'], ['Kara Tahta', '⬛'], ['Kantin', '🍱'],
    ],
  },
  {
    id: 'uzay',
    name: 'Uzay ve Bilim',
    icon: '🔭',
    bg: '#ede9fe',
    items: [
      ['Teleskop', '🔭'], ['Mikroskop', '🔬'], ['Deney Tüpü', '🧪'], ['Petri Kabı', '🧫'],
      ['DNA', '🧬'], ['Mıknatıs', '🧲'], ['Atom', '⚛️'], ['Uydu', '🛰️'],
      ['Dünya', '🌍'], ['Dolunay', '🌕'], ['Hilal', '🌙'], ['Yıldız', '⭐'],
      ['Kayan Yıldız', '🌠'], ['Kuyruklu Yıldız', '☄️'], ['Galaksi', '🌌'], ['Robot Kol', '🦾'],
      ['Beyin', '🧠'], ['Pil', '🔋'], ['Ampul', '💡'], ['Termometre', '🌡️'],
      ['Terazi', '⚖️'], ['Pusula', '🧭'], ['Radyasyon', '☢️'], ['Fosil', '🦴'],
    ],
  },
  {
    id: 'doga',
    name: 'Hava ve Doğa',
    icon: '🌻',
    bg: '#dcfce7',
    items: [
      ['Güneş', '☀️'], ['Ayçiçeği', '🌻'], ['Bulut', '☁️'], ['Yağmur', '🌧️'],
      ['Şimşek', '🌩️'], ['Gökkuşağı', '🌈'], ['Şemsiye', '☂️'], ['Kasırga', '🌪️'],
      ['Sis', '🌫️'], ['Rüzgâr', '🌬️'], ['Dalga', '🌊'], ['Ateş', '🔥'],
      ['Damla', '💧'], ['Lale', '🌷'], ['Kiraz Çiçeği', '🌸'], ['Hibiskus', '🌺'],
      ['Kaktüs', '🌵'], ['Palmiye', '🌴'], ['Ağaç', '🌳'], ['Çam Ağacı', '🌲'],
      ['Akçaağaç Yaprağı', '🍁'], ['Kuru Yaprak', '🍂'], ['Dört Yapraklı Yonca', '🍀'], ['Kaya', '🪨'],
      ['Odun', '🪵'], ['Deniz Kabuğu', '🐚'], ['Parçalı Bulutlu', '⛅'], ['Kuş Yuvası', '🪺'],
    ],
  },
  {
    id: 'yiyecekler',
    name: 'Yiyecekler',
    icon: '🍕',
    bg: '#fed7aa',
    items: [
      ['Pizza', '🍕'], ['Hamburger', '🍔'], ['Hot Dog', '🌭'], ['Patates Kızartması', '🍟'],
      ['Taco', '🌮'], ['Sandviç', '🥪'], ['Dürüm', '🌯'], ['Patlamış Mısır', '🍿'],
      ['Pretzel', '🥨'], ['Çıtır Tavuk', '🍗'],
      ['Döner', '🥙'], ['Lahmacun', '🫓'], ['Mantı', '🥟'], ['İçli Köfte', '🍢'],
      ['Pilav', '🍚'], ['Kuru Fasulye', '🍲'], ['Menemen', '🥘'], ['Börek', '🫔'],
      ['Mercimek Çorbası', '🥣'], ['Sütlaç', '🍮'],
      ['Sushi', '🍣'], ['Makarna', '🍝'], ['Ramen', '🍜'], ['Kruvasan', '🥐'],
      ['Krep', '🥞'], ['Falafel', '🧆'],
      ['Pasta', '🍰'], ['Donut', '🍩'], ['Cupcake', '🧁'], ['Kurabiye', '🍪'],
      ['Dondurma', '🍦'], ['Çikolata', '🍫'], ['Waffle', '🧇'], ['Lokum', '🍬'],
      ['Peynir', '🧀'], ['Zeytin', '🫒'], ['Haşlanmış Yumurta', '🥚'], ['Bal', '🍯'],
      ['Sucuk', '🥓'], ['Simit', '🥯'],
    ],
  },
]

let order = 0
export const CATEGORIES: Category[] = RAW.map((c) => ({
  id: c.id,
  name: c.name,
  icon: c.icon,
  bg: c.bg,
  cards: c.items.map(([name, emoji], i) => ({
    id: `${c.id}:${String(i + 1).padStart(2, '0')}`,
    name,
    emoji,
    bg: c.bg,
    categoryId: c.id,
    order: order++,
  })),
}))

export const DEFAULT_CATEGORY_ID = 'yilbasi'

const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]))
const CARD_BY_ID = new Map(CATEGORIES.flatMap((c) => c.cards).map((card) => [card.id, card]))

export function getCategory(id: string): Category | null {
  return CATEGORY_BY_ID.get(id) ?? null
}

export function getCard(id: string | null | undefined): Card | null {
  return id ? (CARD_BY_ID.get(id) ?? null) : null
}

/**
 * Seçili kategorilerin kart havuzu. Aynı isimli kartlar (ör. Hayvanlar ve Böcekler'deki "Kelebek",
 * Sinema ve Film'deki "Titanik") karışık modda tek karta indirilir: board'da iki aynı isim olmasın.
 */
export function buildPool(categoryIds: string[]): Card[] {
  const seen = new Set<string>()
  const pool: Card[] = []
  for (const id of categoryIds) {
    for (const card of getCategory(id)?.cards ?? []) {
      const key = card.name.toLocaleLowerCase('tr')
      if (seen.has(key)) continue
      seen.add(key)
      pool.push(card)
    }
  }
  return pool
}

/** Eski odalar (kategori özelliğinden önce) için yedek board. */
export const FALLBACK_BOARD = (getCategory(DEFAULT_CATEGORY_ID)?.cards ?? []).slice(0, BOARD_SIZE).map((c) => c.id)

// Surat emojileri: hiçbir kartla karışmaz. Fotoğraflı avatarlar veritabanından gelir (lib/photoAvatars.ts).
export const AVATARS: AvatarOption[] = [
  { id: 'cool', emoji: '😎', label: 'Havalı' },
  { id: 'nerd', emoji: '🤓', label: 'İnek öğrenci' },
  { id: 'angel', emoji: '😇', label: 'Masum' },
  { id: 'star', emoji: '🤩', label: 'Hayran' },
  { id: 'wink', emoji: '😜', label: 'Şakacı' },
  { id: 'disguise', emoji: '🥸', label: 'Kılık değiştirmiş' },
  { id: 'sleepy', emoji: '😴', label: 'Uykucu' },
  { id: 'clown', emoji: '🤡', label: 'Palyaço' },
  { id: 'monocle', emoji: '🧐', label: 'Dedektif bakışı' },
  { id: 'hug', emoji: '🤗', label: 'Sarılgan' },
  { id: 'devil', emoji: '😈', label: 'Şeytan' },
  { id: 'cold', emoji: '🥶', label: 'Üşümüş' },
]

export const DEFAULT_AVATAR_ID = 'cool'

export function getAvatar(id: string): AvatarOption {
  return AVATARS.find((a) => a.id === id) ?? AVATARS[0]
}

// En fazla 4 oyuncu: her birine benzersiz bir renk.
export const PLAYER_COLORS = ['#f97316', '#0ea5e9', '#22c55e', '#e11d48']

/** Board her zaman 3 satır; sütun sayısı kart sayısından gelir (24 → 8, 18 → 6). */
export function boardColumns(cardCount: number): number {
  return Math.max(1, Math.ceil(cardCount / 3))
}
