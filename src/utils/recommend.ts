import { MOOD_BY_ID, YEAR_RANGES } from '../data/moods';
import type { FilterState, MediaItem, RankedMedia, TimeSlotId } from '../types/media';

export function formatDuration(item: MediaItem): string {
  if (item.type === 'anime' && item.episodes) {
    return `${item.episodes} eps · ${item.runtimeMinutes} mnt`;
  }
  if (item.type === 'anime' && !item.episodes) {
    return item.format === 'Film Anime' ? `${item.runtimeMinutes} menit` : `Berjalan · ${item.runtimeMinutes} mnt/eps`;
  }
  const hrs = Math.floor(item.runtimeMinutes / 60);
  const mins = item.runtimeMinutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}j ${mins}m`;
  if (hrs > 0) return `${hrs} jam`;
  return `${mins} menit`;
}

export function formatDurationClean(item: MediaItem): string {
  if (item.type === 'anime' && item.episodes) {
    return `${item.episodes} episode`;
  }
  if (item.type === 'anime' && !item.episodes) {
    return item.format === 'Film Anime' ? `${item.runtimeMinutes} mnt` : 'Ongoing';
  }
  const hrs = Math.floor(item.runtimeMinutes / 60);
  const mins = item.runtimeMinutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}j ${mins}m`;
  if (hrs > 0) return `${hrs} jam`;
  return `${mins} mnt`;
}

export function matchesTimeSlot(item: MediaItem, slot: TimeSlotId): boolean {
  if (slot === 'semua') return true;
  if (item.type === 'film' || !item.episodes) {
    if (slot === 'singkat') return item.runtimeMinutes <= 119;
    if (slot === 'santai') return item.runtimeMinutes >= 115 && item.runtimeMinutes <= 190;
    if (slot === 'maraton') return item.runtimeMinutes >= 135;
    return true;
  }
  // Serial anime
  if (slot === 'singkat') return item.episodes <= 12 && item.runtimeMinutes <= 28;
  if (slot === 'santai') return item.episodes <= 13;
  if (slot === 'maraton') return item.episodes >= 13;
  return true;
}

function buildMatchReason(item: MediaItem, filters: FilterState): string {
  const parts: string[] = [];

  if (filters.mood !== 'semua' && item.moods.includes(filters.mood)) {
    const label = MOOD_BY_ID[filters.mood].shortLabel.toLowerCase();
    parts.push(`Pas buat suasana ${label}`);
  }
  if (filters.genre !== 'semua' && item.genres.includes(filters.genre)) {
    parts.push(`genre ${filters.genre}`);
  }
  if (filters.timeSlot !== 'semua') {
    if (filters.timeSlot === 'singkat') {
      parts.push(item.episodes ? `ringkas ${item.episodes} episode` : `selesai ${item.runtimeMinutes} mnt`);
    } else if (filters.timeSlot === 'maraton') {
      parts.push(item.episodes ? `cocok maraton ${item.episodes} episode` : 'durasi layar lebar puas');
    } else {
      parts.push(item.episodes ? `${item.episodes} episode pas untuk akhir pekan` : `durasi ${formatDurationClean(item)}`);
    }
  }

  if (parts.length > 0 && item.reason) {
    return `${parts.join(', ')}. ${item.reason}`;
  }
  return item.reason || `Rating tinggi ${item.rating.toFixed(1)} dari komunitas penonton.`;
}

function scoreItem(item: MediaItem, filters: FilterState): number {
  let score = 64;
  // Rating baseline (up to +18)
  score += Math.max(0, (item.rating - 6.0) * 6);
  // Mood match (strongest signal)
  if (filters.mood !== 'semua') {
    const idx = item.moods.indexOf(filters.mood);
    if (idx === 0) score += 16;
    else if (idx > 0) score += 10;
    else {
      const moodPrefs = MOOD_BY_ID[filters.mood].preferredGenres;
      const overlap = item.genres.filter((g) => moodPrefs.includes(g)).length;
      score += overlap * 3;
    }
  } else {
    score += 10;
  }
  // Genre bonus
  if (filters.genre !== 'semua' && item.genres.includes(filters.genre)) {
    score += 6;
  }
  // Time slot fit
  if (filters.timeSlot !== 'semua' && matchesTimeSlot(item, filters.timeSlot)) {
    score += 4;
  }
  // Popularity tie-breaker
  score += Math.min(4, item.popularity / 120000);
  return Math.min(99, Math.round(score));
}

export function filterAndRank(items: MediaItem[], filters: FilterState): RankedMedia[] {
  const q = filters.query.trim().toLowerCase();
  const yearObj = YEAR_RANGES.find((r) => r.id === filters.yearRange);

  const filtered = items.filter((item) => {
    if (filters.type !== 'semua' && item.type !== filters.type) return false;
    if (filters.genre !== 'semua' && !item.genres.includes(filters.genre)) return false;
    if (yearObj && yearObj.min !== undefined && yearObj.max !== undefined) {
      if (item.year < yearObj.min || item.year > yearObj.max) return false;
    }
    if (!matchesTimeSlot(item, filters.timeSlot)) return false;
    const selectedMood = filters.mood;
    if (selectedMood !== 'semua' && !q) {
      if (!item.moods.includes(selectedMood)) return false;
    }
    if (q) {
      const haystack = `${item.title} ${item.originalTitle || ''} ${item.creator} ${item.genres.join(' ')} ${item.year}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const ranked: RankedMedia[] = filtered.map((item) => ({
    ...item,
    matchScore: scoreItem(item, filters),
    matchReason: buildMatchReason(item, filters),
  }));

  ranked.sort((a, b) => {
    if (filters.sortBy === 'rating') return b.rating - a.rating || b.popularity - a.popularity;
    if (filters.sortBy === 'populer') return b.popularity - a.popularity || b.rating - a.rating;
    if (filters.sortBy === 'terbaru') return b.year - a.year || b.rating - a.rating;
    return b.matchScore - a.matchScore || b.rating - a.rating;
  });

  return ranked;
}

export function extractGenres(items: MediaItem[]): string[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const g of item.genres) {
      counts.set(g, (counts.get(g) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([g]) => g);
}

export function findSimilar(target: MediaItem, pool: MediaItem[], limit = 4): MediaItem[] {
  return pool
    .filter((i) => i.id !== target.id)
    .map((i) => {
      const genreHits = i.genres.filter((g) => target.genres.includes(g)).length;
      const moodHits = i.moods.filter((m) => target.moods.includes(m)).length;
      const typeBonus = i.type === target.type ? 1 : 0.4;
      return { item: i, score: genreHits * 3 + moodHits * 2 + typeBonus + i.rating * 0.2 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item);
}
