import { MOOD_BY_ID } from '../data/moods';
import type { MediaItem, MoodId } from '../types/media';

type MoodKey = Exclude<MoodId, 'semua'>;

const ALL_MOODS: MoodKey[] = [
  'senang',
  'santai',
  'romantis',
  'tegang',
  'sedih',
  'tertawa',
];

export interface SimilarityRecommendation {
  item: MediaItem;
  /** Raw cosine similarity in range [0, 1] */
  cosine: number;
  /** Rounded percentage in range [1, 100] */
  matchPercent: number;
  sharedGenres: string[];
  sharedMoods: MoodKey[];
  reason: string;
}

export interface TasteProfileResult {
  recommendations: SimilarityRecommendation[];
  favoriteCount: number;
  watchlistCount: number;
  topGenres: string[];
  topMoods: MoodKey[];
}

/**
 * Computes the dot product and L2-norm cosine similarity of two equal-length
 * numeric vectors directly (no external black-box library).
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dot = 0;
  let magASq = 0;
  let magBSq = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    magASq += a * a;
    magBSq += b * b;
  }

  if (magASq === 0 || magBSq === 0) return 0;
  return dot / (Math.sqrt(magASq) * Math.sqrt(magBSq));
}

function buildFeatureSpace(catalog: MediaItem[]): {
  genres: string[];
  moods: MoodKey[];
  genreIndex: Map<string, number>;
  moodIndex: Map<MoodKey, number>;
  dimensionCount: number;
} {
  const genreSet = new Set<string>();
  for (const item of catalog) {
    for (const g of item.genres) {
      if (g) genreSet.add(g);
    }
  }
  const genres = Array.from(genreSet).sort((a, b) => a.localeCompare(b));
  const genreIndex = new Map<string, number>();
  genres.forEach((g, idx) => genreIndex.set(g, idx));

  const moodIndex = new Map<MoodKey, number>();
  ALL_MOODS.forEach((m, idx) => moodIndex.set(m, genres.length + idx));

  return {
    genres,
    moods: ALL_MOODS,
    genreIndex,
    moodIndex,
    dimensionCount: genres.length + ALL_MOODS.length,
  };
}

function vectorizeItem(
  item: MediaItem,
  space: ReturnType<typeof buildFeatureSpace>
): number[] {
  const vec = new Array<number>(space.dimensionCount).fill(0);

  for (const g of item.genres) {
    const idx = space.genreIndex.get(g);
    if (idx !== undefined) vec[idx] = 1;
  }

  for (const m of item.moods) {
    const idx = space.moodIndex.get(m);
    if (idx !== undefined) vec[idx] = 1;
  }

  return vec;
}

function formatHonestReason(sharedGenres: string[], sharedMoods: MoodKey[]): string {
  const moodLabels = sharedMoods.map((m) => MOOD_BY_ID[m].shortLabel.toLowerCase());
  const gCount = sharedGenres.length;
  const mCount = moodLabels.length;

  if (gCount >= 2 && mCount >= 1) {
    return `Sama-sama bergenre ${sharedGenres[0]} & ${sharedGenres[1]} · suasana ${moodLabels[0]}`;
  }
  if (gCount === 1 && mCount >= 2) {
    return `Genre ${sharedGenres[0]} · suasana ${moodLabels[0]} & ${moodLabels[1]}`;
  }
  if (gCount === 1 && mCount === 1) {
    return `Sama-sama bergenre ${sharedGenres[0]} · suasana ${moodLabels[0]}`;
  }
  if (gCount >= 2) {
    return `Sama-sama bergenre ${sharedGenres[0]} & ${sharedGenres[1]}`;
  }
  if (gCount === 1) {
    return `Sama-sama bergenre ${sharedGenres[0]}`;
  }
  if (mCount >= 2) {
    return `Sama-sama bernuansa ${moodLabels[0]} & ${moodLabels[1]}`;
  }
  if (mCount === 1) {
    return `Sama-sama bernuansa ${moodLabels[0]}`;
  }
  return 'Profil genre dan suasana hati beririsan dengan koleksimu';
}

/**
 * Recommends unseen titles similar to the user's favorites (+ watchlist signal)
 * using explicit cosine similarity over a multi-hot Genre + Mood vector space.
 *
 * Returns an empty recommendation list when `favoriteIds` is empty so the UI
 * never fabricates fake scores without user favorites.
 */
export function computeSimilarToFavorites(
  catalog: MediaItem[],
  favoriteIds: string[],
  watchlistIds: string[],
  limit = 4
): TasteProfileResult {
  const favSet = new Set(favoriteIds);
  const watchSet = new Set(watchlistIds);
  const favoriteItems = catalog.filter((item) => favSet.has(item.id));
  const watchlistItems = catalog.filter(
    (item) => watchSet.has(item.id) && !favSet.has(item.id)
  );

  if (favoriteItems.length === 0) {
    return {
      recommendations: [],
      favoriteCount: 0,
      watchlistCount: watchlistItems.length,
      topGenres: [],
      topMoods: [],
    };
  }

  const space = buildFeatureSpace(catalog);
  const tasteVector = new Array<number>(space.dimensionCount).fill(0);

  // Favorites carry full weight (1.0); watchlist adds softer interest signal (0.5).
  for (const item of favoriteItems) {
    const v = vectorizeItem(item, space);
    for (let i = 0; i < space.dimensionCount; i += 1) {
      tasteVector[i] += v[i] * 1.0;
    }
  }
  for (const item of watchlistItems) {
    const v = vectorizeItem(item, space);
    for (let i = 0; i < space.dimensionCount; i += 1) {
      tasteVector[i] += v[i] * 0.5;
    }
  }

  const topGenres = space.genres
    .map((g, idx) => ({ label: g, weight: tasteVector[idx] }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.label.localeCompare(b.label))
    .slice(0, 3)
    .map((entry) => entry.label);

  const topMoods = space.moods
    .map((m, i) => ({ mood: m, weight: tasteVector[space.genres.length + i] }))
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 2)
    .map((entry) => entry.mood);

  const scored: SimilarityRecommendation[] = [];

  for (const candidate of catalog) {
    // Never recommend titles already in favorites or watchlist.
    if (favSet.has(candidate.id) || watchSet.has(candidate.id)) continue;

    const candidateVector = vectorizeItem(candidate, space);
    const cosine = cosineSimilarity(tasteVector, candidateVector);
    if (cosine <= 0) continue;

    const sharedGenres = candidate.genres
      .map((g) => {
        const idx = space.genreIndex.get(g);
        return { genre: g, score: idx !== undefined ? tasteVector[idx] : 0 };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.genre.localeCompare(b.genre))
      .slice(0, 2)
      .map((entry) => entry.genre);

    const sharedMoods = candidate.moods
      .map((m) => {
        const idx = space.moodIndex.get(m);
        return { mood: m, score: idx !== undefined ? tasteVector[idx] : 0 };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map((entry) => entry.mood);

    scored.push({
      item: candidate,
      cosine,
      matchPercent: Math.max(1, Math.min(100, Math.round(cosine * 100))),
      sharedGenres,
      sharedMoods,
      reason: formatHonestReason(sharedGenres, sharedMoods),
    });
  }

  scored.sort(
    (a, b) =>
      b.cosine - a.cosine ||
      b.item.rating - a.item.rating ||
      b.item.popularity - a.item.popularity
  );

  return {
    recommendations: scored.slice(0, limit),
    favoriteCount: favoriteItems.length,
    watchlistCount: watchlistItems.length,
    topGenres,
    topMoods,
  };
}
