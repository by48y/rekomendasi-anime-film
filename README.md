# SoraKino — Rekomendasi Anime & Film

Website rekomendasi anime dan film berbasis suasana hati, waktu luang, genre, dan tahun rilis dengan tampilan glassy sidebar dan data poster asli.

## Fitur Utama

- **Pemilih suasana hati**: Semangat, Santai, Romantis, Tegang, Haru, dan Komedi — latar atmosfer berubah lembut mengikuti mood pilihan.
- **Filter lengkap**: Jenis tontonan (Semua / Anime / Film), durasi luang, genre, tahun rilis, dan urutan (Paling cocok, Rating tertinggi, Terpopuler, Terbaru).
- **Glassy Sidebar interaktif**: Dapat diciutkan (`Ctrl+B`) ke dok kapsul ramping atau diperluas dengan rel putih kontekstual terpadu.
- **Pencarian langsung (`Ctrl+K`)**: Mencari katalog lokal instan sekaligus mengambil hasil terbaru dari API publik (AniList GraphQL dengan cadangan Jikan v4 untuk anime; TMDB API v3 bila `VITE_TMDB_API_KEY` tersedia, atau katalog publik IMDb + Wikipedia tanpa API key).
- **Mirip Favoritmu**: Rekomendasi berbasis *cosine similarity* atas vektor genre dan suasana hati dari daftar Favorit (plus sinyal lebih ringan dari Tonton Nanti). Judul yang sudah disimpan tidak direkomendasikan ulang, dan kosong secara jujur bila belum ada favorit.
- **Halaman detail & koleksi lokal**: Sinopsis, alasan kecocokan, link trailer, rekomendasi serupa, serta Favorit, Tonton Nanti, dan status Selesai yang tersimpan di `localStorage`.
- **Acak rekomendasi**: Roulette visual cepat untuk memilihkan satu tontonan sesuai filter aktif.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
npm run preview
```

Memperbarui katalog awal (80 judul asli):

```bash
npm run seed
```

## Variabel Lingkungan Opsional

Salin `.env.example` menjadi `.env` jika ingin menggunakan kunci TMDB API v3 sendiri untuk pencarian film langsung:

```env
VITE_TMDB_API_KEY=your_tmdb_v3_key
```

Tanpa kunci tersebut, aplikasi tetap berjalan penuh dengan katalog kurasi dan API publik tanpa kunci.
