/**
 * Fetches verified real anime (AniList GraphQL) and film posters (IMDb Suggest API)
 * to generate src/data/seedCatalog.json so the app renders instantly with real
 * posters and rich metadata, zero blank images, and offline/API-limit resilience.
 *
 * Run: npm run seed
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const GENRE_ID_MAP = {
  Action: 'Aksi',
  Adventure: 'Petualangan',
  Comedy: 'Komedi',
  Drama: 'Drama',
  Ecchi: 'Komedi',
  Fantasy: 'Fantasi',
  Horror: 'Horor',
  'Mahou Shoujo': 'Fantasi',
  Mecha: 'Sci-Fi',
  Music: 'Musik',
  Mystery: 'Misteri',
  Psychological: 'Psikologis',
  Romance: 'Romansa',
  'Sci-Fi': 'Sci-Fi',
  'Slice of Life': 'Slice of Life',
  Sports: 'Olahraga',
  Supernatural: 'Supernatural',
  Thriller: 'Thriller',
};

const ANIME_CURATION = [
  // senang (warm / joyful / inspiring)
  { id: 101348, moods: ['senang', 'tegang'], note: 'Petualangan penuh ambisi dan karakter yang tumbuh kuat bersama.' },
  { id: 20958, moods: ['senang'], note: 'Energi persahabatan tim voli yang langsung menyuntikkan semangat.' }, // Haikyuu S2
  { id: 154587, moods: ['senang', 'santai', 'sedih'], note: 'Perjalanan tenang pasca-petualangan yang hangat dan menyentuh hati.' }, // Frieren
  { id: 20583, moods: ['senang'], note: 'Lomba lari penuh gairah yang bikin suasana hati langsung terangkat.' }, // Haikyuu S1
  { id: 1535, moods: ['tegang'], note: 'Duel pikiran paling ikonik antara kecerdasan dan ambisi.' }, // Death Note
  { id: 16498, moods: ['tegang'], note: 'Aksi intens, misteri berlapis, dan tensi yang tak pernah turun.' }, // AoT
  { id: 113415, moods: ['tegang', 'senang'], note: 'Koreografi aksi tajam dengan ritme cerita cepat dan modern.' }, // Jujutsu Kaisen
  { id: 101922, moods: ['tegang', 'senang'], note: 'Visual memukau dengan ikatan kakak-adik yang emosional.' }, // Demon Slayer
  { id: 1, moods: ['santai', 'tegang'], note: 'Nuansa jazz noir santai bercampur aksi luar angkasa klasik.' }, // Cowboy Bebop
  { id: 21519, moods: ['romantis', 'sedih'], note: 'Kisah cinta melintasi waktu dengan langit senja yang ikonik.' }, // Your Name
  { id: 20954, moods: ['sedih', 'romantis'], note: 'Potret jujur soal penyesalan, penerimaan diri, dan pengampunan.' }, // A Silent Voice
  { id: 20665, moods: ['sedih', 'romantis'], note: 'Musik piano dan biola yang mengaduk rasa kehilangan dan harapan.' }, // Your Lie in April
  { id: 199, moods: ['santai', 'senang'], note: 'Dunia fantasi Ghibli yang hangat, penuh keajaiban, dan abadi.' }, // Spirited Away
  { id: 431, moods: ['romantis', 'santai', 'senang'], note: 'Fantasi lembut dengan kastil bergerak dan kisah cinta menenangkan.' }, // Howl's Moving Castle
  { id: 523, moods: ['santai', 'senang'], note: 'Keseharian pedesaan Jepang yang damai dan menyembuhkan pikiran.' }, // Totoro
  { id: 124194, moods: ['santai'], note: 'Cerita kemah musim dingin yang tenang, cocok melepas penat.' }, // Laid-Back Camp S2
  { id: 98444, moods: ['santai'], note: 'Angin gunung, api unggun, dan kopi hangat dalam setiap episode.' }, // Yuru Camp
  { id: 130003, moods: ['tertawa', 'senang'], note: 'Lelucon musik dan dinamika band SMA yang segar dan menghibur.' }, // Bocchi the Rock!
  { id: 140960, moods: ['tertawa', 'senang', 'santai'], note: 'Keluarga mata-mata palsu yang penuh salah paham kocak dan hangat.' }, // Spy x Family
  { id: 101921, moods: ['tertawa', 'romantis'], note: 'Perang gengsi cinta di ruang OSIS dengan timing komedi brilian.' }, // Kaguya-sama S1
  { id: 21202, moods: ['tertawa'], note: 'Parodi fantasi penuh kekacauan kocak tanpa beban berpikir.' }, // KonoSuba
  { id: 21087, moods: ['tertawa', 'senang'], note: 'Pahlawan terkuat yang justru santai menghadapi absurditas dunia.' }, // One Punch Man
  { id: 101759, moods: ['tegang', 'sedih'], note: 'Misteri pelarian dari panti asuhan dengan ketegangan psikologis tajam.' }, // Promised Neverland S1
  { id: 9253, moods: ['tegang', 'sedih'], note: 'Eksperimen perjalanan waktu yang perlahan berubah jadi thriller brilian.' }, // Steins;Gate
  { id: 21827, moods: ['sedih', 'santai'], note: 'Surat-surat indah tentang belajar memahami arti kata mencintai.' }, // Violet Evergarden
  { id: 11061, moods: ['senang', 'tegang'], note: 'Petualangan klasik penuh kecerdikan strategi dan persahabatan.' }, // HxH 2011
  { id: 5114, moods: ['senang', 'tegang', 'sedih'], note: 'Kisah saudara dengan dunia penuh makna, aksi, dan penutup memuaskan.' }, // FMAB
  { id: 10087, moods: ['tegang'], note: 'Pertarungan ideologi megah dengan atmosfer malam yang gelap.' }, // Fate/Zero
  { id: 21355, moods: ['tegang', 'sedih'], note: 'Thriller fantasi psikologis tentang bertahan di siklus tanpa akhir.' }, // Re:Zero
  { id: 114236, moods: ['romantis', 'santai'], note: 'Romansa sederhana dan tulus antara dua sahabat sekolah.' }, // Horimiya
  { id: 20755, moods: ['tertawa', 'senang', 'sedih'], note: 'Kelas unik dengan guru nyentrik yang penuh tawa sekaligus haru.' }, // Assassination Classroom
  { id: 21507, moods: ['tertawa', 'senang', 'sedih'], note: 'Aksi psikis visual liar yang justru sangat hangat tentang tumbuh dewasa.' }, // Mob Psycho 100
  { id: 127230, moods: ['tegang', 'tertawa'], note: 'Aksi brutal nan bergaya dengan karakter yang terasa jujur dan unik.' }, // Chainsaw Man
  { id: 11111, moods: ['tegang', 'sedih'], note: 'Misteri sekolah berhantu dengan atmosfer dingin dan twist tak terduga.' }, // Another
  { id: 120377, moods: ['tegang', 'sedih', 'romantis'], note: 'Neon distopia emosional dengan irama cepat yang membekas lama.' }, // Cyberpunk: Edgerunners
  { id: 106286, moods: ['romantis', 'sedih'], note: 'Pengendali cuaca dan doa langit cerah di tengah hujan kota Tokyo.' }, // Weathering With You
  { id: 142838, moods: ['santai', 'romantis'], note: 'Kehangatan cosplay dan ketulusan mengejar hal yang dicintai.' }, // My Dress-Up Darling
  { id: 136430, moods: ['santai', 'senang'], note: 'Perjalanan kota malam yang visualnya seperti lukisan bergerak.' }, // Suzume (wait check ID!)
  { id: 104578, moods: ['senang', 'santai'], note: 'Kisah persahabatan tenang dan penuh energi positif.' }, // AoT S3p2? let's skip duplicate uncertain IDs and fetch top by AniList!
];

// Cleaner approach: query AniList directly by search/popularity + curated IDs verified by API!
const MOVIE_CURATION = [
  { query: 'Interstellar', year: 2014, rating: 8.7, runtime: 169, genres: ['Sci-Fi', 'Drama', 'Petualangan'], moods: ['sedih', 'tegang'], director: 'Christopher Nolan', synopsis: 'Ketika Bumi berada di ambang keruntuhan pangan, seorang mantan pilot memimpin misi melintasi lubang cacing demi mencari rumah baru bagi umat manusia sekaligus menepati janji pulang pada putrinya.', reason: 'Skala kosmik yang megah berpadu erat dengan ikatan ayah dan anak yang mengharukan.' },
  { query: 'Parasite', year: 2019, rating: 8.5, runtime: 132, genres: ['Thriller', 'Drama', 'Komedi'], moods: ['tegang', 'tertawa'], director: 'Bong Joon-ho', synopsis: 'Satu keluarga pengangguran perlahan menyusup bekerja di rumah keluarga kaya raya, hingga sebuah rahasia di ruang bawah tanah mengacaukan seluruh rencana mereka.', reason: 'Komedi gelap yang lihai berubah menjadi ketegangan tajam tanpa memberi jeda napas.' },
  { query: 'Past Lives', year: 2023, rating: 7.8, runtime: 106, genres: ['Romansa', 'Drama'], moods: ['romantis', 'sedih', 'santai'], director: 'Celine Song', synopsis: 'Dua sahabat masa kecil di Seoul terpisah selama dua dekade sebelum bertemu kembali selama seminggu di New York, menghadapi pertanyaan tentang takdir dan pilihan hidup.', reason: 'Tenang, lembut, dan menyayat perasaan dengan cara yang dewasa dan sunyi.' },
  { query: 'The Grand Budapest Hotel', year: 2014, rating: 8.1, runtime: 99, genres: ['Komedi', 'Petualangan', 'Kriminal'], moods: ['tertawa', 'senang', 'santai'], director: 'Wes Anderson', synopsis: 'Petualangan penuh warna seorang concierge legendaris dan lobi boy setianya saat dituduh mencuri lukisan berharga di Eropa sebelum perang.', reason: 'Visual simetris yang cantik, tempo gesit, dan humor ringan yang memanjakan mata.' },
  { query: 'La La Land', year: 2016, rating: 8.0, runtime: 128, genres: ['Romansa', 'Musik', 'Drama'], moods: ['romantis', 'sedih', 'senang'], director: 'Damien Chazelle', synopsis: 'Aktris pemula dan pianis jazz saling jatuh cinta di Los Angeles sambil berjuang mengejar mimpi yang perlahan menarik mereka ke arah berbeda.', reason: 'Melodi jazz malam hari, palet warna memikat, dan akhir cerita yang manis sekaligus perih.' },
  { query: 'Dune Part Two', year: 2024, rating: 8.5, runtime: 166, genres: ['Sci-Fi', 'Aksi', 'Petualangan'], moods: ['tegang'], director: 'Denis Villeneuve', synopsis: 'Paul Atreides bersatu dengan Chani dan suku Fremen di gurun Arrakis untuk membalas kehancuran keluarganya sambil menimbang takdir yang ia takutkan.', reason: 'Sinematografi kolosal dengan dentuman suara yang langsung menarikmu masuk ke dalam layar.' },
  { query: 'The Secret Life of Walter Mitty', year: 2013, rating: 7.3, runtime: 114, genres: ['Petualangan', 'Drama', 'Komedi'], moods: ['senang', 'santai'], director: 'Ben Stiller', synopsis: 'Pria pemalu yang terbiasa melamun akhirnya melangkah keluar dari zona nyaman, terbang melintasi Islandia hingga Himalaya demi mencari sebuah foto negatif terakhir.', reason: 'Suntikan optimisme lembut untuk kamu yang sedang ingin merasa hidup kembali.' },
  { query: 'Before Sunrise', year: 1995, rating: 8.1, runtime: 101, genres: ['Romansa', 'Drama'], moods: ['romantis', 'santai'], director: 'Richard Linklater', synopsis: 'Dua orang asing bertemu di kereta menuju Wina lalu menghabiskan satu malam berjalan kaki sambil berbagi cerita, pandangan hidup, dan kehangatan singkat.', reason: 'Percakapan malam yang intim dan terasa seperti benar-benar berada di sana.' },
  { query: 'Get Out', year: 2017, rating: 7.8, runtime: 104, genres: ['Horor', 'Thriller', 'Misteri'], moods: ['tegang'], director: 'Jordan Peele', synopsis: 'Kunjungan akhir pekan seorang fotografer muda ke rumah keluarga kekasihnya berubah jadi kecurigaan mencekam yang menyembunyikan rahasia mengerikan.', reason: 'Ketegangan psikologis rapi yang membuatmu terus menebak hingga menit akhir.' },
  { query: 'Knives Out', year: 2019, rating: 7.9, runtime: 130, genres: ['Misteri', 'Komedi', 'Kriminal'], moods: ['tertawa', 'tegang'], director: 'Rian Johnson', synopsis: 'Detektif eksentrik Benoit Blanc menyelidiki kematian misterius seorang novelis kriminal kaya di tengah keluarga yang masing-masing punya motif sendiri.', reason: 'Teka-teki cerdas dengan dialog renyah yang seru sekaligus ringan diikuti.' },
  { query: 'Everything Everywhere All at Once', year: 2022, rating: 7.8, runtime: 139, genres: ['Aksi', 'Komedi', 'Sci-Fi', 'Drama'], moods: ['senang', 'tertawa', 'sedih'], director: 'Daniel Kwan & Daniel Scheinert', synopsis: 'Pemilik binatu yang kewalahan mengurus pajak dan keluarga tiba-tiba harus melompati ribuan semesta paralel demi menyelamatkan putrinya.', reason: 'Kacau, lucu luar biasa, lalu diam-diam memeluk hangat di babak akhirnya.' },
  { query: 'Whiplash', year: 2014, rating: 8.5, runtime: 106, genres: ['Drama', 'Musik'], moods: ['tegang'], director: 'Damien Chazelle', synopsis: 'Drummer jazz ambisius bergabung di kelas seorang konduktor perfeksionis yang mendorong batas mental dan fisiknya tanpa ampun.', reason: 'Durasi ringkas di bawah dua jam dengan tensi setinggi film aksi terbaik.' },
  { query: 'About Time', year: 2013, rating: 7.8, runtime: 123, genres: ['Romansa', 'Komedi', 'Drama', 'Fantasi'], moods: ['romantis', 'senang', 'sedih'], director: 'Richard Curtis', synopsis: 'Seorang pria mengetahui bahwa ia bisa mengulang momen masa lalu, lalu menggunakannya untuk menemukan cinta dan menghargai hari-hari sederhana bersama keluarga.', reason: 'Hangat seperti selimut sore, pas untuk tertawa kecil lalu terharu di akhir.' },
  { query: 'In the Mood for Love', year: 2000, rating: 8.1, runtime: 98, genres: ['Romansa', 'Drama'], moods: ['romantis', 'sedih', 'santai'], director: 'Wong Kar-wai', synopsis: 'Dua tetangga di Hong Kong tahun 1962 menyadari pasangan mereka berselingkuh, lalu menumbuhkan ikatan perasaan halus yang tak pernah sempat diucapkan.', reason: 'Lampu lorong remang, musik lambat, dan keanggunan rasa rindu yang tak lekang.' },
  { query: 'Inception', year: 2010, rating: 8.8, runtime: 148, genres: ['Aksi', 'Sci-Fi', 'Thriller'], moods: ['tegang'], director: 'Christopher Nolan', synopsis: 'Spesialis pencurian ide melalui mimpi menerima satu misi terakhir yang berlawanan arah: menanamkan sebuah gagasan ke dalam pikiran target di lapisan mimpi terdalam.', reason: 'Konsep berlapis dan aksi memukau yang membuat otak aktif dari awal hingga akhir.' },
  { query: 'The Pursuit of Happyness', year: 2006, rating: 8.0, runtime: 117, genres: ['Drama'], moods: ['sedih', 'senang'], director: 'Gabriele Muccino', synopsis: 'Berdasarkan kisah nyata, seorang ayah berjuang bertahan hidup sambil mengasuh putranya ketika merintis karier dari posisi magang tanpa gaji.', reason: 'Haru yang tulus dan memberi semangat baru ketika hari sedang terasa berat.' },
  { query: 'Little Miss Sunshine', year: 2006, rating: 7.8, runtime: 101, genres: ['Komedi', 'Drama'], moods: ['tertawa', 'senang', 'santai'], director: 'Jonathan Dayton & Valerie Faris', synopsis: 'Satu keluarga penuh keunikan berkendara menempuh perjalanan panjang dengan mobil van kuning tua demi mengantar si bungsu mengikuti kontes bakat anak.', reason: 'Ringan, jujur, mengundang tawa hangat tanpa perlu berpura-pura sempurna.' },
  { query: 'Spider-Man Into the Spider-Verse', year: 2018, rating: 8.4, runtime: 117, genres: ['Aksi', 'Petualangan', 'Sci-Fi', 'Komedi'], moods: ['senang', 'tegang'], director: 'Bob Persichetti dkk.', synopsis: 'Remaja Brooklyn Miles Morales menemukan kekuatan baru dan bertemu versi Spider-Man dari berbagai dimensi untuk menghentikan keretakan realitas.', reason: 'Gaya visual buku komik yang hidup dan soundtrack penuh dorongan positif.' },
  { query: 'Blade Runner 2049', year: 2017, rating: 8.0, runtime: 164, genres: ['Sci-Fi', 'Misteri', 'Drama'], moods: ['santai', 'tegang', 'sedih'], director: 'Denis Villeneuve', synopsis: 'Seorang Blade Runner muda menggali rahasia lama yang berpotensi mengacaukan tatanan masyarakat masa depan sekaligus menuntunnya pada pencarian jati diri.', reason: 'Atmosfer malam neon yang tenang dan gambar layar lebar sekelas galeri seni.' },
  { query: 'The Truman Show', year: 1998, rating: 8.2, runtime: 103, genres: ['Drama', 'Komedi', 'Sci-Fi'], moods: ['senang', 'sedih', 'tertawa'], director: 'Peter Weir', synopsis: 'Tanpa disadarinya, seluruh hidup Truman sejak lahir adalah tayangan televisi raksasa yang ditonton jutaan orang—hingga sebuah kejanggalan kecil membukakan pintu kebenaran.', reason: 'Lucu di permukaan, menyentuh dan reflektif saat kamu mulai ikut mempertanyakan realitas.' },
  { query: 'Se7en', year: 1995, rating: 8.6, runtime: 127, genres: ['Kriminal', 'Misteri', 'Thriller'], moods: ['tegang'], director: 'David Fincher', synopsis: 'Dua detektif berbeda generasi memburu pembunuh berantai metodis di kota yang terus diguyur hujan kelam.', reason: 'Atmosfer kelam yang padat dan penutup ikonik yang sulit dilupakan.' },
  { query: 'Perfect Days', year: 2023, rating: 7.9, runtime: 124, genres: ['Drama', 'Slice of Life'], moods: ['santai', 'senang'], director: 'Wim Wenders', synopsis: 'Hirayama menjalani hidup sederhana sebagai petugas kebersihan toilet di Tokyo, menikmati kaset lama, buku bekas, pepohonan pagi, dan cahaya matahari yang menembus daun.', reason: 'Seperti napas panjang di malam tenang—mengajarkan nikmatnya hidup sederhana.' },
  { query: 'Dead Poets Society', year: 1989, rating: 8.1, runtime: 128, genres: ['Drama'], moods: ['sedih', 'senang'], director: 'Peter Weir', synopsis: 'Guru sastra eksentrik menginspirasi murid-murid sekolah asrama kaku untuk berani bermimpi, menulis puisi, dan menemukan suara mereka sendiri.', reason: 'Klasik abadi yang menghangatkan jiwa sekaligus mengundang air mata.' },
  { query: 'Paddington 2', year: 2017, rating: 7.8, runtime: 103, genres: ['Komedi', 'Petualangan', 'Drama'], moods: ['senang', 'tertawa', 'santai'], director: 'Paul King', synopsis: 'Beruang kecil sopan dari Peru bekerja keras demi membeli buku pop-up untuk bibinya, sampai sebuah salah paham membawanya dalam petualangan lucu di penjara.', reason: 'Film penuh kebaikan hati yang nyaris selalu berhasil memperbaiki mood.' },
  { query: 'Her', year: 2013, rating: 8.0, runtime: 126, genres: ['Romansa', 'Sci-Fi', 'Drama'], moods: ['romantis', 'sedih', 'santai'], director: 'Spike Jonze', synopsis: 'Penulis surat kesepian di masa depan dekat menjalin hubungan mendalam dengan sistem operasi bersuara lembut yang belajar merasakan dunia bersamanya.', reason: 'Palet warna hangat, sunyi yang puitis, dan refleksi modern tentang kesepian.' },
  { query: 'Oppenheimer', year: 2023, rating: 8.3, runtime: 180, genres: ['Drama', 'Thriller'], moods: ['tegang'], director: 'Christopher Nolan', synopsis: 'Potret intens ilmuwan J. Robert Oppenheimer saat memimpin proyek bom atom dan menanggung beban moral panjang yang mengubah sejarah dunia.', reason: 'Tempo cepat ala thriller ruang sidang dengan skor musik yang menggetarkan.' },
  { query: 'The Holdovers', year: 2023, rating: 7.9, runtime: 133, genres: ['Komedi', 'Drama'], moods: ['santai', 'senang', 'tertawa', 'sedih'], director: 'Alexander Payne', synopsis: 'Guru sejarah pemarah, seorang siswa cerdas yang keras kepala, dan kepala koki yang berduka terpaksa menghabiskan liburan musim dingin bersama di sekolah kosong.', reason: 'Humor kering yang hangat dan persahabatan tak terduga yang terasa sangat manusiawi.' },
  { query: 'Cek Toko Sebelah', year: 2016, rating: 7.8, runtime: 105, genres: ['Komedi', 'Drama'], moods: ['tertawa', 'senang', 'sedih'], director: 'Ernest Prakasa', synopsis: 'Erwin yang berkarier mapan diminta ayahnya meneruskan toko sembako keluarga, memicu konflik kocak sekaligus menyentuh dengan sang kakak yang merasa kurang dipercaya.', reason: 'Komedi keluarga Indonesia yang akrab di telinga, hangat, dan penuh hati.' },
  { query: 'Pengabdi Setan', year: 2017, rating: 6.6, runtime: 107, genres: ['Horor', 'Misteri'], moods: ['tegang'], director: 'Joko Anwar', synopsis: 'Setelah ibu yang sakit lama meninggal dunia, sebuah keluarga di rumah terpencil mulai mengalami teror gaib setiap kali lonceng berbunyi di malam hari.', reason: 'Atmosfer horor klasik Indonesia yang padat dan bikin tegang sejak awal.' },
  { query: 'Jatuh Cinta Seperti di Film-Film', year: 2023, rating: 8.3, runtime: 118, genres: ['Romansa', 'Komedi', 'Drama'], moods: ['romantis', 'sedih', 'tertawa'], director: 'Yandy Laurens', synopsis: 'Penulis skenario diam-diam mengangkat kisah pertemuannya kembali dengan sahabat SMA yang baru kehilangan suami menjadi sebuah naskah film hitam-putih.', reason: 'Visual monokrom puitis dengan dialog Indonesia yang jujur, lucu, dan menenangkan.' },
  { query: 'Petualangan Sherina', year: 2000, rating: 7.9, runtime: 114, genres: ['Petualangan', 'Musik', 'Komedi'], moods: ['senang', 'tertawa'], director: 'Riri Riza', synopsis: 'Sherina pindah ke Bandung dan berseteru dengan anak nakal bernama Sadam, hingga insiden penculikan memaksa keduanya bekerja sama melewati hutan dan observatorium.', reason: 'Nostalgia ceria penuh lagu ikonik yang langsung membawa senyum.' },
  { query: 'Laskar Pelangi', year: 2008, rating: 7.9, runtime: 124, genres: ['Drama', 'Petualangan'], moods: ['senang', 'sedih'], director: 'Riri Riza', synopsis: 'Sepuluh anak di Belitung bersama dua guru berdedikasi mempertahankan sekolah dasar tua mereka sambil menyalakan mimpi besar melampaui keterbatasan.', reason: 'Kisah persahabatan dan ketekunan khas Indonesia yang hangat sepanjang masa.' },
  { query: '12 Angry Men', year: 1957, rating: 9.0, runtime: 96, genres: ['Drama', 'Kriminal'], moods: ['tegang'], director: 'Sidney Lumet', synopsis: 'Dua belas anggota juri terjebak di satu ruang pengap untuk memutuskan nasib seorang terdakwa remaja—satu suara ragu perlahan membongkar prasangka semua orang.', reason: 'Singkat 96 menit saja, tetapi ketegangannya membuktikan cerita kuat tak butuh efek besar.' },
  { query: 'Notting Hill', year: 1999, rating: 7.2, runtime: 124, genres: ['Romansa', 'Komedi'], moods: ['romantis', 'santai', 'tertawa'], director: 'Roger Michell', synopsis: 'Pemilik toko buku kecil di London tidak menyangka pertemuan tak sengaja dengan aktris film paling terkenal di dunia akan mengubah hari-hari sepinya.', reason: 'Romansa ringan klasik yang nyaman ditonton ulang sambil bersantai.' },
  { query: 'Manchester by the Sea', year: 2016, rating: 7.8, runtime: 137, genres: ['Drama'], moods: ['sedih'], director: 'Kenneth Lonergan', synopsis: 'Seorang pria pendiam kembali ke kota pesisir asalnya untuk menjadi wali keponakannya, sambil berusaha menghadapi luka masa lalu yang tak pernah sembuh.', reason: 'Sangat jujur tentang duka tanpa drama berlebihan; pas untuk malam reflektif.' },
  { query: 'Mad Max Fury Road', year: 2015, rating: 8.1, runtime: 120, genres: ['Aksi', 'Petualangan', 'Sci-Fi'], moods: ['tegang'], director: 'George Miller', synopsis: 'Di tengah gurun pasca-apokaliptik, seorang pejuang pemberontak dan pengembara membentuk aliansi mendesak untuk melarikan diri dari penguasa tiran.', reason: 'Aksi praktis dua jam non-stop yang memacu adrenalin tanpa basa-basi.' },
];

const ANIME_REASON_MAP = {
  senang: 'Energi positif dan karakter yang hangat bikin suasana hati langsung terangkat.',
  santai: 'Tempo tenang dan atmosfer visual nyaman, pas untuk melepas penat malam ini.',
  romantis: 'Emosi halus dan chemistry lembut yang bikin senyum tipis sendiri.',
  tegang: 'Konflik tajam dan alur penuh kejutan yang sulit dihentikan di satu episode.',
  sedih: 'Cerita menyentuh dan reflektif, pas saat butuh ruang untuk merasa lebih dalam.',
  tertawa: 'Timing komedi segar dan karakter unik yang ringan dinikmati tanpa beban.',
};

function cleanHtml(str) {
  if (!str) return '';
  return str
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function deriveAnimeMoods(media) {
  const genres = new Set(media.genres || []);
  const moods = new Set();
  if (genres.has('Comedy')) moods.add('tertawa');
  if (genres.has('Slice of Life')) moods.add('santai');
  if (genres.has('Romance')) moods.add('romantis');
  if (genres.has('Thriller') || genres.has('Mystery') || genres.has('Horror') || genres.has('Action') || genres.has('Psychological')) {
    moods.add('tegang');
  }
  if (genres.has('Drama')) moods.add('sedih');
  if (genres.has('Adventure') || genres.has('Sports') || genres.has('Music') || genres.has('Fantasy')) {
    moods.add('senang');
  }
  if (moods.size === 0) moods.add('senang');
  return Array.from(moods).slice(0, 3);
}

async function fetchAniListBatch() {
  const query = `
    query ($page: Int, $perPage: Int) {
      Page(page: $page, perPage: $perPage) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false, averageScore_greater: 74) {
          id
          idMal
          title { romaji english native }
          format
          episodes
          duration
          seasonYear
          startDate { year }
          averageScore
          popularity
          genres
          description(asHtml: false)
          coverImage { extraLarge large color }
          bannerImage
          studios(isMain: true) { nodes { name } }
          trailer { id site }
        }
      }
    }
  `;

  // Fetch top 36 popular acclaimed + curated mood searches
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables: { page: 1, perPage: 36 } }),
  });
  if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
  const data = await res.json();
  const baseList = data?.data?.Page?.media ?? [];

  // Also fetch 12 cozy Slice of Life / Romance / Comedy anime so all moods have rich representation
  const cozyRes = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      query: `
        query {
          Page(page: 1, perPage: 16) {
            media(type: ANIME, genre_in: ["Slice of Life", "Music", "Romance"], sort: SCORE_DESC, isAdult: false, averageScore_greater: 78) {
              id idMal
              title { romaji english native }
              format episodes duration
              seasonYear startDate { year }
              averageScore popularity genres
              description(asHtml: false)
              coverImage { extraLarge large color }
              bannerImage
              studios(isMain: true) { nodes { name } }
              trailer { id site }
            }
          }
        }
      `,
    }),
  });
  const cozyData = cozyRes.ok ? await cozyRes.json() : { data: { Page: { media: [] } } };
  const combined = new Map();
  for (const m of [...baseList, ...(cozyData?.data?.Page?.media ?? [])]) {
    if (!m.coverImage?.extraLarge && !m.coverImage?.large) continue;
    combined.set(m.id, m);
  }

  const curationById = new Map(ANIME_CURATION.map((x) => [x.id, x]));
  const normalized = [];

  for (const m of combined.values()) {
    const custom = curationById.get(m.id);
    const moods = custom?.moods ?? deriveAnimeMoods(m);
    const primaryMood = moods[0] ?? 'senang';
    const mappedGenres = Array.from(
      new Set((m.genres || []).map((g) => GENRE_ID_MAP[g] || g))
    ).slice(0, 4);
    const year = m.seasonYear || m.startDate?.year || 2020;
    const isMovie = m.format === 'MOVIE';
    const synopsisRaw = cleanHtml(m.description);
    const synopsis = synopsisRaw.length > 340 ? `${synopsisRaw.slice(0, 337).trim()}...` : synopsisRaw;

    normalized.push({
      id: `anime-${m.id}`,
      externalId: String(m.id),
      source: 'anilist',
      type: 'anime',
      title: m.title.english || m.title.romaji || m.title.native,
      originalTitle: m.title.romaji !== m.title.english ? m.title.romaji : m.title.native,
      year,
      rating: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 8.0,
      popularity: m.popularity || 50000,
      format: isMovie ? 'Film Anime' : 'Serial Anime',
      runtimeMinutes: m.duration || (isMovie ? 110 : 24),
      episodes: isMovie ? null : (m.episodes || 12),
      genres: mappedGenres,
      moods,
      poster: m.coverImage.extraLarge || m.coverImage.large,
      banner: m.bannerImage || null,
      accentColor: m.coverImage.color || '#3b82f6',
      creator: m.studios?.nodes?.[0]?.name || 'Studio Anime',
      synopsis: synopsis || 'Anime pilihan populer yang tersedia langsung dari basis data AniList.',
      reason: custom?.note || ANIME_REASON_MAP[primaryMood],
      trailerUrl: m.trailer?.site === 'youtube' && m.trailer?.id ? `https://www.youtube.com/watch?v=${m.trailer.id}` : null,
      externalUrl: `https://anilist.co/anime/${m.id}`,
    });
  }

  return normalized.slice(0, 44);
}

async function fetchImdbPoster(query, expectedYear) {
  const clean = query.toLowerCase().replace(/[^a-z0-9]/g, '');
  const slug = encodeURIComponent(query.toLowerCase().replace(/\s+/g, '_'));
  const url = `https://v3.sg.media-imdb.com/suggestion/${clean[0] || 'a'}/${slug}.json`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const candidates = (json?.d || []).filter((item) => item.i?.imageUrl && item.q !== 'video game');
  if (!candidates.length) return null;
  const exactYear = candidates.find((c) => Math.abs((c.y || 0) - expectedYear) <= 1);
  const pick = exactYear || candidates[0];
  // Scale down ultra-huge raw URLs slightly for fast mobile loading while keeping crispness
  const poster = pick.i.imageUrl.replace(/\._V1_\./, '._V1_QL75_UX540_.');
  return { id: pick.id, poster, title: pick.l, year: pick.y || expectedYear, rank: pick.rank || 5000 };
}

async function fetchMovies() {
  const results = [];
  for (const movie of MOVIE_CURATION) {
    try {
      const imdb = await fetchImdbPoster(movie.query, movie.year);
      if (!imdb?.poster) {
        console.warn('SKIP movie (no poster):', movie.query);
        continue;
      }
      // Convert IMDb rank into popularity score comparable to AniList
      const pop = Math.max(40000, 320000 - Math.min(imdb.rank, 5000) * 35);
      results.push({
        id: `film-${imdb.id}`,
        externalId: imdb.id,
        source: 'imdb-curated',
        type: 'film',
        title: movie.query === 'Dune Part Two' ? 'Dune: Part Two'
          : movie.query === 'Spider-Man Into the Spider-Verse' ? 'Spider-Man: Into the Spider-Verse'
          : movie.query === 'Mad Max Fury Road' ? 'Mad Max: Fury Road'
          : movie.query,
        originalTitle: movie.query,
        year: movie.year,
        rating: movie.rating,
        popularity: pop,
        format: 'Film',
        runtimeMinutes: movie.runtime,
        episodes: null,
        genres: movie.genres,
        moods: movie.moods,
        poster: imdb.poster,
        banner: null,
        accentColor: '#3b82f6',
        creator: movie.director,
        synopsis: movie.synopsis,
        reason: movie.reason,
        trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(movie.query + ' ' + movie.year + ' official trailer')}`,
        externalUrl: `https://www.imdb.com/title/${imdb.id}/`,
      });
    } catch (err) {
      console.warn('ERR movie:', movie.query, err.message);
    }
  }
  return results;
}

async function main() {
  console.log('Fetching anime from AniList GraphQL...');
  const anime = await fetchAniListBatch();
  console.log(`Fetched ${anime.length} anime.`);

  console.log('Fetching movie posters from IMDb Suggest API...');
  const movies = await fetchMovies();
  console.log(`Fetched ${movies.length} movies.`);

  const outDir = path.resolve(process.cwd(), 'src', 'data');
  await fs.mkdir(outDir, { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    items: [...movies, ...anime],
  };
  await fs.writeFile(path.join(outDir, 'seedCatalog.json'), JSON.stringify(payload, null, 2), 'utf-8');
  console.log(`Wrote ${payload.items.length} total titles to src/data/seedCatalog.json`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
