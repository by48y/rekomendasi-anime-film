export type MediaType = 'anime' | 'film';

export type MoodId =
  | 'semua'
  | 'senang'
  | 'santai'
  | 'romantis'
  | 'tegang'
  | 'sedih'
  | 'tertawa';

export type TimeSlotId = 'semua' | 'singkat' | 'santai' | 'maraton';

export type SortOption = 'cocok' | 'rating' | 'populer' | 'terbaru';

export type NavSection = 'beranda' | 'jelajah' | 'favorit' | 'tonton-nanti';

export interface MediaItem {
  id: string;
  externalId: string;
  source: 'anilist' | 'jikan' | 'tmdb' | 'imdb-curated' | 'imdb-live';
  type: MediaType;
  title: string;
  originalTitle?: string;
  year: number;
  rating: number;
  popularity: number;
  format: string;
  runtimeMinutes: number;
  episodes: number | null;
  genres: string[];
  moods: Exclude<MoodId, 'semua'>[];
  poster: string;
  banner: string | null;
  accentColor: string;
  creator: string;
  synopsis: string;
  reason: string;
  trailerUrl: string | null;
  externalUrl: string | null;
}

export interface MoodConfig {
  id: Exclude<MoodId, 'semua'>;
  label: string;
  shortLabel: string;
  tagline: string;
  dotColor: string;
  glowColor: string;
  preferredGenres: string[];
}

export interface FilterState {
  mood: MoodId;
  timeSlot: TimeSlotId;
  type: 'semua' | MediaType;
  genre: string;
  yearRange: string;
  sortBy: SortOption;
  query: string;
}

export interface RankedMedia extends MediaItem {
  matchScore: number;
  matchReason: string;
}
