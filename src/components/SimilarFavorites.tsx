import { useState } from 'react';
import { Bookmark, Heart, Sparkles, Star } from 'lucide-react';
import type { MediaItem } from '../types/media';
import type { SimilarityRecommendation, TasteProfileResult } from '../utils/similarity';
import { formatDurationClean } from '../utils/recommend';

interface SimilarFavoritesProps {
  profile: TasteProfileResult;
  onOpenDetail: (item: MediaItem) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchlist: (id: string) => void;
  onBrowseAction?: () => void;
  compactEmpty?: boolean;
}

function SimilarCard({
  rec,
  onOpenDetail,
  onToggleFavorite,
  onToggleWatchlist,
}: {
  rec: SimilarityRecommendation;
  onOpenDetail: (item: MediaItem) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchlist: (id: string) => void;
}) {
  const [imgBroken, setImgBroken] = useState(false);
  const { item, matchPercent, reason } = rec;

  return (
    <article
      data-testid="mirip-card"
      className="poster-card flex min-w-0 flex-row overflow-hidden rounded-[22px] border border-white/12 bg-[#0d1627] sm:flex-col"
    >
      {/* Poster: clean 2:3 ratio on both mobile row and desktop column */}
      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        aria-label={`Buka detail ${item.title}`}
        className="relative aspect-[2/3] w-[96px] shrink-0 overflow-hidden bg-[#101c31] text-left focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#82b2ff] sm:w-full"
      >
        {!imgBroken ? (
          <img
            src={item.poster}
            alt={`Poster ${item.title}`}
            loading="lazy"
            decoding="async"
            onError={() => setImgBroken(true)}
            className="poster-img h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col items-center justify-center p-2.5 text-center"
            style={{
              background: `linear-gradient(145deg, ${item.accentColor || '#1e3a8a'}55, #0d1627)`,
            }}
          >
            <span className="font-display text-lg leading-tight text-white">{item.title}</span>
            <span className="mt-1 text-[10px] text-white/75">{item.year}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#070c16]/90 to-transparent" />
        <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-[#08101e]/86 px-2 py-0.5 text-[10px] font-semibold text-white">
          {item.type === 'anime' ? 'Anime' : 'Film'}
        </span>
        <span className="tabular-nums absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border border-white/12 bg-[#08101e]/88 px-2 py-0.5 text-[10.5px] font-semibold text-white">
          <Star className="h-3 w-3 fill-[#f2b84b] text-[#f2b84b]" />
          {item.rating.toFixed(1)}
        </span>
      </button>

      {/* Info body: percent badge stays inside dedicated flex row, never overflows */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3 sm:p-3.5">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="min-w-0 flex-1 text-left focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#82b2ff]"
            >
              <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-white sm:line-clamp-1">
                {item.title}
              </h3>
            </button>
            <span
              data-testid="mirip-percent"
              className="tabular-nums shrink-0 rounded-full border border-[#f2b84b]/40 bg-[#f2b84b]/18 px-2 py-0.5 text-[11px] font-bold text-[#ffd782]"
            >
              {matchPercent}%
            </span>
          </div>

          <p
            data-testid="mirip-genres"
            className="mt-1 line-clamp-1 text-[11.5px] text-[#9eb5d1]"
          >
            {item.year} · {formatDurationClean(item)} ·{' '}
            {Array.from(new Set([...rec.sharedGenres, ...item.genres]))
              .slice(0, 2)
              .join(', ')}
          </p>

          {/* Subtle compositor-safe similarity meter */}
          <div
            aria-hidden="true"
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
          >
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#5c8dff] to-[#f2b84b] transition-transform duration-300"
              style={{ transform: `scaleX(${Math.max(0.05, rec.cosine)})` }}
            />
          </div>

          <p
            data-testid="mirip-reason"
            className="mt-2 line-clamp-2 text-[11.5px] leading-[1.45] text-[#c7d7eb]"
          >
            {reason}
          </p>
        </div>

        {/* Dedicated action bar so icons never collide with poster or match % */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            className="inline-flex h-9 items-center rounded-full bg-white/[0.09] px-3 text-[12px] font-medium text-white transition-colors hover:bg-white/[0.16] active:scale-95"
          >
            Detail
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleFavorite(item.id)}
              aria-label={`Tambahkan ${item.title} ke favorit`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.05] text-white/85 transition-colors hover:border-[#eb6b97]/50 hover:bg-[#eb6b97]/20 hover:text-[#ff9ec0] active:scale-90"
            >
              <Heart className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onToggleWatchlist(item.id)}
              aria-label={`Simpan ${item.title} ke tonton nanti`}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.05] text-white/85 transition-colors hover:border-[#f2b84b]/50 hover:bg-[#f2b84b]/20 hover:text-[#ffd989] active:scale-90"
            >
              <Bookmark className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function SimilarFavorites({
  profile,
  onOpenDetail,
  onToggleFavorite,
  onToggleWatchlist,
  onBrowseAction,
  compactEmpty,
}: SimilarFavoritesProps) {
  const { recommendations, favoriteCount, watchlistCount, topGenres } = profile;

  if (favoriteCount === 0) {
    return (
      <section
        data-testid="similar-favorites-section"
        aria-label="Mirip Favoritmu"
        className={`glass-surface rounded-[24px] ${
          compactEmpty ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#eb6b97]/35 bg-[#eb6b97]/14 text-[#ff9ec0]">
              <Heart className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[26px] leading-[1.08] text-white sm:text-[28px]">
                Mirip Favoritmu
              </h2>
              <p className="mt-1 max-w-[60ch] text-[13px] leading-[1.55] text-[#b8cde6]">
                Tandai minimal satu judul favorit dulu untuk membuka rekomendasi berdasarkan
                kemiripan genre dan suasana hati (cosine similarity).
                {watchlistCount > 0
                  ? ` ${watchlistCount} judul di Tonton Nanti akan ikut dihitung setelah ada favorit.`
                  : ''}
              </p>
            </div>
          </div>

          {onBrowseAction && (
            <button
              type="button"
              onClick={onBrowseAction}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/[0.08] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.15] active:scale-95"
            >
              Pilih favorit
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="similar-favorites-section"
      aria-label="Mirip Favoritmu"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[28px] leading-tight text-white sm:text-[32px]">
              Mirip Favoritmu
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-[#d4e2f5]">
              <Sparkles className="h-3 w-3 text-[#f2b84b]" />
              Cosine similarity
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-[#a6bdd7]">
            Dari {favoriteCount} favorit
            {watchlistCount > 0 ? ` dan ${watchlistCount} antrean` : ''}
            {topGenres.length > 0 ? ` · condong ke ${topGenres.slice(0, 2).join(' & ')}` : ''}.
            Judul tersimpan tidak diulang.
          </p>
        </div>
      </div>

      {recommendations.length > 0 ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {recommendations.map((rec) => (
            <SimilarCard
              key={rec.item.id}
              rec={rec}
              onOpenDetail={onOpenDetail}
              onToggleFavorite={onToggleFavorite}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>
      ) : (
        <div className="glass-surface rounded-[22px] p-5 text-[13px] text-[#b8cde6]">
          Semua judul yang mirip sudah ada di daftar favorit atau antreanmu.
        </div>
      )}
    </section>
  );
}
