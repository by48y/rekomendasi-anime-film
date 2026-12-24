import type { MoodConfig, TimeSlotId } from '../types/media';

export const MOODS: MoodConfig[] = [
  {
    id: 'senang',
    label: 'Ingin Semangat',
    shortLabel: 'Semangat',
    tagline: 'Kisah hangat penuh energi baik untuk mencerahkan malammu.',
    dotColor: '#F5B942',
    glowColor: 'rgba(245, 185, 66, 0.22)',
    preferredGenres: ['Petualangan', 'Olahraga', 'Musik', 'Fantasi'],
  },
  {
    id: 'santai',
    label: 'Santai & Tenang',
    shortLabel: 'Santai',
    tagline: 'Tempo pelan, visual meneduhkan, cocok menemani waktu rehat.',
    dotColor: '#34C77B',
    glowColor: 'rgba(52, 199, 123, 0.2)',
    preferredGenres: ['Slice of Life', 'Fantasi', 'Musik'],
  },
  {
    id: 'romantis',
    label: 'Romantis',
    shortLabel: 'Romantis',
    tagline: 'Percakapan lembut dan rasa rindu yang tinggal lebih lama.',
    dotColor: '#EB6B97',
    glowColor: 'rgba(235, 107, 151, 0.2)',
    preferredGenres: ['Romansa', 'Drama', 'Musik'],
  },
  {
    id: 'tegang',
    label: 'Tegang & Seru',
    shortLabel: 'Tegang',
    tagline: 'Alur padat, misteri berlapis, dan ketegangan sampai kredit.',
    dotColor: '#5C8DFF',
    glowColor: 'rgba(92, 141, 255, 0.24)',
    preferredGenres: ['Thriller', 'Misteri', 'Aksi', 'Psikologis', 'Kriminal', 'Horor'],
  },
  {
    id: 'sedih',
    label: 'Haru & Reflektif',
    shortLabel: 'Haru',
    tagline: 'Cerita jujur untuk menemani malam yang butuh ruang merasa.',
    dotColor: '#98A8FF',
    glowColor: 'rgba(152, 168, 255, 0.2)',
    preferredGenres: ['Drama', 'Romansa', 'Musik'],
  },
  {
    id: 'tertawa',
    label: 'Ingin Tertawa',
    shortLabel: 'Komedi',
    tagline: 'Humor segar dan karakter kocak tanpa beban berpikir berat.',
    dotColor: '#FF8A4C',
    glowColor: 'rgba(255, 138, 76, 0.2)',
    preferredGenres: ['Komedi', 'Slice of Life'],
  },
];

export const MOOD_BY_ID = Object.fromEntries(MOODS.map((m) => [m.id, m])) as Record<
  MoodConfig['id'],
  MoodConfig
>;

export const TIME_SLOTS: { id: TimeSlotId; label: string; hint: string }[] = [
  { id: 'semua', label: 'Semua durasi', hint: 'Bebas waktu' },
  { id: 'singkat', label: 'Di bawah 2 jam', hint: 'Sekali duduk selesai' },
  { id: 'santai', label: '2–3 jam / pendek', hint: 'Film epik atau 1–12 eps' },
  { id: 'maraton', label: 'Siap maraton', hint: 'Serial panjang 13+ eps' },
];

export const YEAR_RANGES: { id: string; label: string; min?: number; max?: number }[] = [
  { id: 'semua', label: 'Semua tahun' },
  { id: '2020s', label: '2020–sekarang', min: 2020, max: 2030 },
  { id: '2010s', label: '2010–2019', min: 2010, max: 2019 },
  { id: '2000s', label: '2000–2009', min: 2000, max: 2009 },
  { id: 'klasik', label: 'Sebelum 2000', min: 1900, max: 1999 },
];
