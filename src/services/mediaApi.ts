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

export async function searchAnimeLive(query: string): Promise<MediaItem[]> {
  if (!query.trim()) return [];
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
      return rows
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
            synopsis: synopsis.length > 340 ? `${synopsis.slice(0, 337).trim()}...` : synopsis || 'Data sinopsis langsung dari AniList.',
            reason: REASON_BY_MOOD[moods[0]],
            trailerUrl: m.trailer?.site === 'youtube' && m.trailer?.id ? `https://www.youtube.com/watch?v=${m.trailer.id}` : null,
            externalUrl: `https://anilist.co/anime/${m.id}`,
          };
        });
    }
  } catch {
    // Fall through to Jikan fallback
  }

  // 2) Fallback: Jikan API v4 (MyAnimeList)
  try {
    const res = await fetchWithTimeout(
      `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8&sfw=true`,
      {},
      4500
    );
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.data || [])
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
          synopsis: synopsis.length > 340 ? `${synopsis.slice(0, 337).trim()}...` : synopsis || 'Data sinopsis langsung dari Jikan / MyAnimeList.',
          reason: REASON_BY_MOOD[moods[0]],
          trailerUrl: a.trailer?.url || null,
          externalUrl: a.url || null,
        };
      });
  } catch {
    return [];
  }
}

export async function searchMoviesLive(query: string): Promise<MediaItem[]> {
  if (!query.trim()) return [];
  const tmdbKey = import.meta.env.VITE_TMDB_API_KEY as string | undefined;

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
        return (json?.results || [])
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
      }
    } catch {
      // Fall through to keyless IMDb Suggest API
    }
  }

  // 2) Keyless live movie search via IMDb Suggest API
  try {
    const clean = query.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!clean) return [];
    const slug = encodeURIComponent(query.toLowerCase().trim().replace(/\s+/g, '_'));
    const res = await fetchWithTimeout(`https://v3.sg.media-imdb.com/suggestion/${clean[0]}/${slug}.json`, {}, 4500);
    if (!res.ok) return [];
    const json = await res.json();
    const candidates = (json?.d || [])
      .filter((c: any) => c.i?.imageUrl && (c.qid === 'movie' || c.qid === 'feature' || c.q === 'feature'))
      .slice(0, 6);

    return await Promise.all(
      candidates.map(async (c: any): Promise<MediaItem> => {
        const poster = String(c.i.imageUrl).replace(/\._V1_\./, '._V1_QL75_UX540_.');
        let synopsis = `${c.l}${c.y ? ` (${c.y})` : ''} — dibintangi ${c.s || 'pemeran ternama'}.`;
        try {
          const wikiTitle = encodeURIComponent(`${c.l.replace(/\s+/g, '_')}_(film)`);
          const wRes = await fetchWithTimeout(`https://en.wikipedia.org/api/rest_v1/page/summary/${wikiTitle}`, {}, 2600);
          if (wRes.ok) {
            const w = await wRes.json();
            if (w.extract && w.type !== 'disambiguation') {
              synopsis = w.extract.length > 320 ? `${w.extract.slice(0, 317).trim()}...` : w.extract;
            }
          }
        } catch {
          // keep compact IMDb summary
        }
        return {
          id: `film-${c.id}`,
          externalId: c.id,
          source: 'imdb-live',
          type: 'film',
          title: c.l,
          originalTitle: c.l,
          year: c.y || 2020,
          rating: 7.4,
          popularity: Math.max(20000, 260000 - Math.min(c.rank || 5000, 8000) * 28),
          format: 'Film',
          runtimeMinutes: 118,
          episodes: null,
          genres: ['Drama'],
          moods: ['santai', 'tegang'],
          poster,
          banner: null,
          accentColor: '#3b82f6',
          creator: c.s ? String(c.s).split(',')[0] : 'Live IMDb',
          synopsis,
          reason: 'Hasil pencarian langsung dengan poster asli dari katalog publik.',
          trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(c.l + ' ' + (c.y || '') + ' official trailer')}`,
          externalUrl: `https://www.imdb.com/title/${c.id}/`,
        };
      })
    );
  } catch {
    return [];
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
