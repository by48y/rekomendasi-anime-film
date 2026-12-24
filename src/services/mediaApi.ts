import type { MediaItem, MoodId } from '../types/media';

const GENRE_MAP: Record<string, string> = {
  Action: 'Aksi',
  Adventure: 'Petualangan',
  Comedy: 'Komedi',
  Drama: 'Drama',
  Fantasy: 'Fantasi',
  Horror: 'Horor',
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
  Crime: 'Kriminal',
  'Science Fiction': 'Sci-Fi',
  Family: 'Keluarga',
  Animation: 'Animasi',
};

const TMDB_GENRE_ID: Record<number, string> = {
  28: 'Aksi',
  12: 'Petualangan',
  16: 'Animasi',
  35: 'Komedi',
  80: 'Kriminal',
  18: 'Drama',
  14: 'Fantasi',
  27: 'Horor',
  10402: 'Musik',
  9648: 'Misteri',
  10749: 'Romansa',
  878: 'Sci-Fi',
  53: 'Thriller',
};

function stripHtml(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferMoods(genres: string[]): Exclude<MoodId, 'semua'>[] {
  const s = new Set(genres);
  const out = new Set<Exclude<MoodId, 'semua'>>();
  if (s.has('Komedi')) out.add('tertawa');
  if (s.has('Slice of Life')) out.add('santai');
  if (s.has('Romansa')) out.add('romantis');
  if (s.has('Thriller') || s.has('Misteri') || s.has('Horor') || s.has('Aksi') || s.has('Psikologis') || s.has('Kriminal')) {
    out.add('tegang');
  }
  if (s.has('Drama')) out.add('sedih');
  if (s.has('Petualangan') || s.has('Olahraga') || s.has('Musik') || s.has('Fantasi')) out.add('senang');
  if (out.size === 0) out.add('santai');
  return Array.from(out).slice(0, 3);
}

const REASON_BY_MOOD: Record<Exclude<MoodId, 'semua'>, string> = {
  senang: 'Energi positif dan karakter kuat yang bikin suasana hati langsung terangkat.',
  santai: 'Tempo nyaman dan atmosfer visual lembut untuk melepas penat.',
  romantis: 'Emosi halus dan chemistry hangat yang berkesan lama.',
  tegang: 'Konflik intens dan alur penuh kejutan dari awal sampai akhir.',
  sedih: 'Cerita jujur dan reflektif, pas untuk malam yang tenang.',
  tertawa: 'Humor ringan yang langsung mencairkan suasana.',
};

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    window.clearTimeout(id);
  }
}

export interface LiveSearchResult {
  items: MediaItem[];
  failed: boolean;
  sourceLabel: string;
}

export async function searchAnimeLive(query: string): Promise<LiveSearchResult> {
  if (!query.trim()) return { items: [], failed: false, sourceLabel: 'AniList' };
  let anyFailure = false;

  // 1) Try AniList GraphQL (fast, CORS open, no key required)
  try {
    const gql = `
      query ($search: String) {
        Page(page: 1, perPage: 10) {
          media(search: $search, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
            id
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
    `;
    const res = await fetchWithTimeout('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: gql, variables: { search: query } }),
    }, 5000);
    if (res.ok) {
      const json = await res.json();
      const rows = json?.data?.Page?.media ?? [];
      const items = rows
        .filter((m: any) => m.coverImage?.extraLarge || m.coverImage?.large)
        .map((m: any): MediaItem => {
          const genres = Array.from(new Set((m.genres || []).map((g: string) => GENRE_MAP[g] || g))).slice(0, 4) as string[];
          const moods = inferMoods(genres);
          const isMovie = m.format === 'MOVIE';
          const synopsis = stripHtml(m.description);
          return {
            id: `anime-${m.id}`,
            externalId: String(m.id),
            source: 'anilist',
            type: 'anime',
            title: m.title.english || m.title.romaji || m.title.native,
            originalTitle: m.title.romaji !== m.title.english ? m.title.romaji : m.title.native,
            year: m.seasonYear || m.startDate?.year || 2020,
            rating: m.averageScore ? Number((m.averageScore / 10).toFixed(1)) : 7.5,
            popularity: m.popularity || 10000,
            format: isMovie ? 'Film Anime' : 'Serial Anime',
            runtimeMinutes: m.duration || (isMovie ? 105 : 24),
            episodes: isMovie ? null : m.episodes || 12,
            genres,
            moods,
            poster: m.coverImage.extraLarge || m.coverImage.large,
            banner: m.bannerImage || null,
            accentColor: m.coverImage.color || '#3b82f6',
            creator: m.studios?.nodes?.[0]?.name || 'Studio Anime',
            synopsis: synopsis.length > 340 ? `${synopsis.slice(0, 337).replace(/[\s.,;:!?—-]+$/, '')}…` : synopsis || 'Data sinopsis langsung dari AniList.',
            reason: REASON_BY_MOOD[moods[0]],
            trailerUrl: m.trailer?.site === 'youtube' && m.trailer?.id ? `https://www.youtube.com/watch?v=${m.trailer.id}` : null,
            externalUrl: `https://anilist.co/anime/${m.id}`,
          };
        });
      return { items, failed: false, sourceLabel: 'AniList' };
    }
    anyFailure = true;
  } catch {
    anyFailure = true;
  }

  // 2) Fallback: Jikan API v4 (MyAnimeList)
  try {
    const res = await fetchWithTimeout(
      `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8&sfw=true`,
      {},
      4500
    );
    if (!res.ok) return { items: [], failed: true, sourceLabel: 'AniList & Jikan' };
    const json = await res.json();
    const items = (json?.data || [])
      .filter((a: any) => a.images?.webp?.large_image_url || a.images?.jpg?.large_image_url)
      .map((a: any): MediaItem => {
        const genres = Array.from(new Set((a.genres || []).map((g: any) => GENRE_MAP[g.name] || g.name))).slice(0, 4) as string[];
        const moods = inferMoods(genres);
        const isMovie = a.type === 'Movie';
        const synopsis = stripHtml(a.synopsis);
        return {
          id: `jikan-${a.mal_id}`,
          externalId: String(a.mal_id),
          source: 'jikan',
          type: 'anime',
          title: a.title_english || a.title,
          originalTitle: a.title,
          year: a.year || a.aired?.prop?.from?.year || 2020,
          rating: a.score ? Number(a.score.toFixed(1)) : 7.5,
          popularity: a.members || 10000,
          format: isMovie ? 'Film Anime' : 'Serial Anime',
          runtimeMinutes: isMovie ? 105 : 24,
          episodes: isMovie ? null : a.episodes || 12,
          genres,
          moods,
          poster: a.images?.webp?.large_image_url || a.images?.jpg?.large_image_url,
          banner: null,
          accentColor: '#3b82f6',
          creator: a.studios?.[0]?.name || 'Studio Anime',
          synopsis: synopsis.length > 340 ? `${synopsis.slice(0, 337).replace(/[\s.,;:!?—-]+$/, '')}…` : synopsis || 'Data sinopsis langsung dari Jikan / MyAnimeList.',
          reason: REASON_BY_MOOD[moods[0]],
          trailerUrl: a.trailer?.url || null,
          externalUrl: a.url || null,
        };
      });
    return { items, failed: false, sourceLabel: 'Jikan' };
  } catch {
    return { items: [], failed: anyFailure || true, sourceLabel: 'AniList & Jikan' };
  }
}

export async function searchMoviesLive(query: string): Promise<LiveSearchResult> {
  if (!query.trim()) return { items: [], failed: false, sourceLabel: 'Film' };
  const tmdbKey = import.meta.env.VITE_TMDB_API_KEY as string | undefined;
  let tmdbFailed = false;

  // 1) If env key exists, use official TMDB API v3
  if (tmdbKey && tmdbKey.trim().length > 8) {
    try {
      const res = await fetchWithTimeout(
        `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(tmdbKey)}&query=${encodeURIComponent(query)}&language=id-ID&page=1`,
        {},
        5000
      );
      if (res.ok) {
        const json = await res.json();
        const items = (json?.results || [])
          .filter((m: any) => m.poster_path)
          .slice(0, 10)
          .map((m: any): MediaItem => {
            const genres = (m.genre_ids || []).map((id: number) => TMDB_GENRE_ID[id]).filter(Boolean).slice(0, 4);
            const moods = inferMoods(genres);
            const year = m.release_date ? Number(m.release_date.slice(0, 4)) : 2020;
            return {
              id: `tmdb-${m.id}`,
              externalId: String(m.id),
              source: 'tmdb',
              type: 'film',
              title: m.title,
              originalTitle: m.original_title,
              year,
              rating: m.vote_average ? Number(m.vote_average.toFixed(1)) : 7.0,
              popularity: Math.round((m.popularity || 10) * 1500),
              format: 'Film',
              runtimeMinutes: 118,
              episodes: null,
              genres: genres.length ? genres : ['Drama'],
              moods,
              poster: `https://image.tmdb.org/t/p/w500${m.poster_path}`,
              banner: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : null,
              accentColor: '#3b82f6',
              creator: 'TMDB Catalog',
              synopsis: m.overview || 'Sinopsis film langsung dari basis data TMDB.',
              reason: REASON_BY_MOOD[moods[0]],
              trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(m.title + ' ' + year + ' trailer')}`,
              externalUrl: `https://www.themoviedb.org/movie/${m.id}`,
            };
          });
        return { items, failed: false, sourceLabel: 'TMDB' };
      }
      tmdbFailed = true;
    } catch {
      tmdbFailed = true;
    }
  }

  // 2) Keyless CORS-safe live movie search via Wikipedia API (origin=* works on all domains)
  try {
    const searchUrl =
      `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*` +
      `&generator=search&gsrsearch=${encodeURIComponent(query + ' film')}&gsrlimit=6` +
      `&prop=extracts&exintro=1&explaintext=1&exsentences=2`;
    const res = await fetchWithTimeout(searchUrl, {}, 4500);
    if (!res.ok) return { items: [], failed: true, sourceLabel: tmdbFailed ? 'TMDB & Wikipedia' : 'Wikipedia' };
    const json = await res.json();
    const pages = Object.values(json?.query?.pages || {}) as Array<{
      pageid: number;
      title: string;
      extract?: string;
    }>;

    const filmPages = pages
      .filter((p) => {
        const text = `${p.title} ${p.extract || ''}`.toLowerCase();
        return text.includes('film') || text.includes('movie');
      })
      .slice(0, 4);

    const resolved = await Promise.all(
      filmPages.map(async (p): Promise<MediaItem | null> => {
        try {
          const sumRes = await fetchWithTimeout(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(p.title.replace(/\s+/g, '_'))}`,
            {},
            3000
          );
          if (!sumRes.ok) return null;
          const sum = await sumRes.json();
          const poster = sum.originalimage?.source || sum.thumbnail?.source;
          if (!poster) return null;
          const yearMatch = String(sum.extract || p.extract || '').match(/\b(19|20)\d{2}\b/);
          const year = yearMatch ? Number(yearMatch[0]) : 2020;
          const cleanTitle = p.title.replace(/\s*\([^)]*film\)\s*$/i, '').trim();
          const rawExtract = String(sum.extract || p.extract || '').trim();
          const synopsis =
            rawExtract.length > 320
              ? `${rawExtract.slice(0, 317).replace(/[\s.,;:!?—-]+$/, '')}…`
              : rawExtract || 'Film dari pencarian langsung katalog publik.';
          return {
            id: `wiki-film-${p.pageid}`,
            externalId: String(p.pageid),
            source: 'imdb-live',
            type: 'film',
            title: cleanTitle,
            originalTitle: cleanTitle,
            year,
            rating: 7.5,
            popularity: 120000,
            format: 'Film',
            runtimeMinutes: 118,
            episodes: null,
            genres: ['Drama'],
            moods: ['santai', 'tegang'],
            poster,
            banner: null,
            accentColor: '#3b82f6',
            creator: 'Wikipedia Cinema',
            synopsis,
            reason: 'Hasil pencarian langsung dari ensiklopedia film publik.',
            trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanTitle + ' ' + year + ' official trailer')}`,
            externalUrl: sum.content_urls?.desktop?.page || null,
          };
        } catch {
          return null;
        }
      })
    );

    return {
      items: resolved.filter((item): item is MediaItem => item !== null),
      failed: false,
      sourceLabel: 'Wikipedia',
    };
  } catch {
    return { items: [], failed: true, sourceLabel: tmdbFailed ? 'TMDB & Wikipedia' : 'Wikipedia' };
  }
}

export function mergeCatalog(base: MediaItem[], live: MediaItem[]): MediaItem[] {
  const byKey = new Map<string, MediaItem>();
  for (const item of base) {
    byKey.set(`${item.type}:${item.title.toLowerCase()}`, item);
  }
  for (const item of live) {
    const key = `${item.type}:${item.title.toLowerCase()}`;
    if (!byKey.has(key)) {
      byKey.set(key, item);
    }
  }
  return Array.from(byKey.values());
}

export function hasTmdbKey(): boolean {
  const key = import.meta.env.VITE_TMDB_API_KEY as string | undefined;
  return Boolean(key && key.trim().length > 8);
}
