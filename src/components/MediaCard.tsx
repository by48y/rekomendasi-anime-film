import { useState } from 'react';
import { Bookmark, Heart, Star } from 'lucide-react';
import type { RankedMedia } from '../types/media';
import { formatDurationClean } from '../utils/recommend';

interface MediaCardProps {
  item: RankedMedia;
  isFavorite: boolean;
  isWatchlisted: boolean;
  featured?: boolean;
  onOpenDetail: (item: RankedMedia) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchlist: (id: string) => void;
}

export function MediaCard({
  item,
  isFavorite,
  isWatchlisted,
  featured,
  onOpenDetail,
  onToggleFavorite,
  onToggleWatchlist,
}: MediaCardProps) {
  const [imgBroken, setImgBroken] = useState(false);

  return (
    <article
      className={`poster-card group relative flex flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#0d1627] ${
        featured ? 'sm:col-span-2 sm:flex-row' : ''
      }`}
    >
      {/* Poster surface — poster IS the main color of the card */}
      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        aria-label={`Buka detail ${item.title}`}
        className={`relative block overflow-hidden bg-[#101c31] text-left focus-visible:outline-none ${
          featured ? 'aspect-[2/3] w-full sm:w-[44%] sm:shrink-0' : 'aspect-[2/3] w-full'
        }`}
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
            className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
            style={{
              background: `linear-gradient(145deg, ${item.accentColor || '#1e3a8a'}55, #0d1627)`,
            }}
          >
            <span className="font-display text-2xl leading-tight text-white">{item.title}</span>
            <span className="mt-2 text-xs text-white/70">{item.year}</span>
          </div>
        )}

        {/* Scrim gradient keeps metadata crisp over bright posters */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070c16]/95 via-[#070c16]/45 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#070c16]/70 to-transparent" />

        {/* Top badges */}
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-[#09111f]/78 px-2.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm border border-white/15">
            {item.type === 'anime' ? 'Anime' : 'Film'}
          </span>
        </div>

        {/* Bottom rating */}
        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-white">
          <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[#09111f]/80 px-2 py-0.5 backdrop-blur-sm border border-white/12">
            <Star className="h-3 w-3 fill-[#f2b84b] text-[#f2b84b]" />
            {item.rating.toFixed(1)}
          </span>
          <span className="tabular-nums rounded-full bg-[#09111f]/72 px-2 py-0.5 text-[10.5px] font-medium text-[#dce8f8]">
            {item.year}
          </span>
        </div>
      </button>

      {/* Quick actions floating top-right (accessible on touch & desktop) */}
      <div className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(item.id);
          }}
          aria-label={isFavorite ? `Hapus ${item.title} dari favorit` : `Tambahkan ${item.title} ke favorit`}
          className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors duration-150 active:scale-90 ${
            isFavorite
              ? 'border-[#eb6b97]/65 bg-[#eb6b97]/30 text-[#ff9ec0]'
              : 'border-white/18 bg-[#09111f]/68 text-white/90 hover:bg-[#09111f]/90'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#ff9ec0]' : ''}`} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchlist(item.id);
          }}
          aria-label={
            isWatchlisted
              ? `Hapus ${item.title} dari tonton nanti`
              : `Simpan ${item.title} ke tonton nanti`
          }
          className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors duration-150 active:scale-90 ${
            isWatchlisted
              ? 'border-[#f2b84b]/65 bg-[#f2b84b]/28 text-[#ffd989]'
              : 'border-white/18 bg-[#09111f]/68 text-white/90 hover:bg-[#09111f]/90'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isWatchlisted ? 'fill-[#ffd989]' : ''}`} />
        </button>
      </div>

      {/* Info block */}
      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        className={`flex flex-1 flex-col justify-between gap-2 p-3.5 text-left ${
          featured ? 'sm:p-5 sm:pt-14' : ''
        }`}
      >
        <div>
          <h3
            className={`font-semibold leading-snug text-white ${
              featured
                ? 'line-clamp-2 text-[14px] sm:line-clamp-none sm:font-display sm:text-[30px] sm:font-normal sm:leading-[1.06]'
                : 'line-clamp-1 text-[14px]'
            }`}
          >
            {item.title}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-[#9cb3ce]">
            <span className="line-clamp-1">
              {formatDurationClean(item)} · {item.genres.slice(0, 2).join(', ')}
            </span>
            {featured && (
              <span className="tabular-nums hidden shrink-0 rounded-full bg-[#f2b84b]/18 px-2 py-0.5 text-[10.5px] font-semibold text-[#ffd37d] sm:inline-flex">
                Cocok {item.matchScore}%
              </span>
            )}
          </div>

          {featured && (
            <div className="hidden sm:block">
              <p className="mt-3 line-clamp-3 text-[13px] leading-[1.58] text-[#cbd9ec]">
                {item.synopsis}
              </p>
              <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] leading-[1.5] text-[#e8f0fb]">
                <span className="font-semibold text-[#ffd37d]">Alasan cocok: </span>
                {item.matchReason}
              </p>
            </div>
          )}

          <p className={`mt-1.5 line-clamp-2 text-[11.5px] leading-[1.45] text-[#b4c8e0] ${featured ? 'sm:hidden' : ''}`}>
            {item.matchReason}
          </p>
        </div>

        {featured && (
          <span className="mt-2 hidden w-fit items-center rounded-full bg-white/12 px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors group-hover:bg-white group-hover:text-[#0e1626] sm:inline-flex">
            Buka detail
          </span>
        )}
      </button>
    </article>
  );
}
