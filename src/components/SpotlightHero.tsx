import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bookmark, Check, Dice5, Heart, Play, Star } from 'lucide-react';
import type { RankedMedia } from '../types/media';
import { formatDurationClean } from '../utils/recommend';

interface SpotlightHeroProps {
  item: RankedMedia;
  isFavorite: boolean;
  isWatchlisted: boolean;
  onOpenDetail: (item: RankedMedia) => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchlist: (id: string) => void;
  onOpenRandomizer: () => void;
  moodLabel?: string;
}

export function SpotlightHero({
  item,
  isFavorite,
  isWatchlisted,
  onOpenDetail,
  onToggleFavorite,
  onToggleWatchlist,
  onOpenRandomizer,
  moodLabel,
}: SpotlightHeroProps) {
  const [posterBroken, setPosterBroken] = useState(false);
  const [backdropBroken, setBackdropBroken] = useState(false);
  const backdropSrc = item.banner || item.poster;

  useEffect(() => {
    setPosterBroken(false);
    setBackdropBroken(false);
  }, [item.id]);

  return (
    <section
      aria-label="Rekomendasi utama malam ini"
      className="hero-stage relative overflow-hidden rounded-[28px] border border-white/14 bg-[#0b1322] shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
    >
      {/* Atmospheric blurred artwork behind heavy scrim so real poster drives mood color */}
      <AnimatePresence mode="wait">
        <motion.div
          key={item.id}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
          className="pointer-events-none absolute inset-0"
        >
          {backdropSrc && !backdropBroken ? (
            <img
              src={backdropSrc}
              alt=""
              aria-hidden="true"
              onError={() => setBackdropBroken(true)}
              className="h-full w-full object-cover object-center opacity-40 blur-[26px] scale-110"
              loading="eager"
            />
          ) : null}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(100deg, rgba(7,12,22,0.95) 0%, rgba(8,14,26,0.82) 48%, rgba(8,14,26,0.48) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,12,22,0.12) 0%, rgba(7,12,22,0.86) 100%)',
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="relative z-10 grid items-center gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_188px] lg:grid-cols-[minmax(0,1fr)_212px] lg:p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={`info-${item.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="min-w-0 max-w-[62ch]"
          >
            <div className="mb-3 flex items-start gap-3.5 md:block md:mb-0">
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                aria-label={`Buka detail ${item.title}`}
                className="aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-[#111c30] shadow-lg md:hidden"
              >
                {!posterBroken ? (
                  <img
                    src={item.poster}
                    alt={`Poster ${item.title}`}
                    onError={() => setPosterBroken(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#182946] p-2 text-center text-[10px] font-medium text-white/80">
                    {item.title}
                  </div>
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium text-[#d4e2f5] sm:mb-3 sm:gap-2 sm:text-[12px]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/10 px-2.5 py-0.5 text-white sm:py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f2b84b]" />
                    {moodLabel ? `Pilihan ${moodLabel}` : 'Pilihan utama'}
                  </span>
                  <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[#c9daee] sm:px-2.5 sm:py-1">
                    {item.format}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[#f2b84b]/18 px-2 py-0.5 font-semibold text-[#ffd37d] sm:px-2.5 sm:py-1">
                    <Star className="h-3 w-3 fill-[#f2b84b] text-[#f2b84b] sm:h-3.5 sm:w-3.5" />
                    {item.rating.toFixed(1)}
                  </span>
                  <span className="tabular-nums text-[#a8bdd6]">{item.year}</span>
                  <span className="text-[#a8bdd6]">{formatDurationClean(item)}</span>
                </div>

                <h1 className="font-display text-[32px] leading-[1.0] tracking-[-0.015em] text-white sm:text-[50px] lg:text-[58px]">
                  {item.title}
                </h1>
              </div>
            </div>

            <p className="mt-3 line-clamp-3 max-w-[58ch] text-[14px] leading-[1.6] text-[#cbd9ec] sm:text-[14.5px]">
              {item.synopsis}
            </p>

            {/* Why this fits user's choice */}
            <div className="mt-4 rounded-2xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5 text-[12.5px] leading-[1.5] text-[#e8f0fb]">
              <span className="font-semibold text-[#ffd37d]">Kenapa cocok: </span>
              {item.matchReason}
            </div>

            {/* Action row */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f7f9fc] px-5 text-[13.5px] font-semibold text-[#0e1626] shadow-[0_10px_28px_rgba(0,0,0,0.28)] transition-transform duration-150 hover:bg-white active:scale-96"
              >
                <Play className="h-4 w-4 fill-[#0e1626]" />
                Lihat detail
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(item.id)}
                className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 active:scale-96 ${
                  isWatchlisted
                    ? 'border-[#f2b84b]/50 bg-[#f2b84b]/20 text-[#ffe0a0]'
                    : 'border-white/16 bg-white/[0.07] text-white hover:bg-white/[0.14]'
                }`}
              >
                {isWatchlisted ? (
                  <Check className="h-4 w-4" strokeWidth={2.3} />
                ) : (
                  <Bookmark className="h-4 w-4" strokeWidth={1.9} />
                )}
                {isWatchlisted ? 'Di antrean' : 'Tonton nanti'}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(item.id)}
                aria-label={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-150 active:scale-95 ${
                  isFavorite
                    ? 'border-[#eb6b97]/55 bg-[#eb6b97]/22 text-[#ff9ec0]'
                    : 'border-white/16 bg-white/[0.07] text-white hover:bg-white/[0.14]'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#ff9ec0]' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onOpenRandomizer}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/14 bg-white/[0.05] px-4 text-[13px] font-medium text-[#d4e2f5] transition-colors duration-150 hover:bg-white/[0.12] hover:text-white active:scale-96"
              >
                <Dice5 className="h-4 w-4" />
                Acak lain
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Crisp right portrait poster — real artwork as hero centerpiece */}
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          aria-label={`Buka detail ${item.title}`}
          className="poster-card group hidden aspect-[2/3] w-full overflow-hidden rounded-[22px] border border-white/22 bg-[#111c30] text-left shadow-[0_22px_48px_rgba(0,0,0,0.52)] md:block"
        >
          <AnimatePresence mode="wait">
            {!posterBroken ? (
              <motion.img
                key={`poster-${item.id}`}
                src={item.poster}
                alt={`Poster ${item.title}`}
                onError={() => setPosterBroken(true)}
                initial={{ opacity: 0.25, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="poster-img h-full w-full object-cover"
              />
            ) : (
              <div
                key={`poster-fallback-${item.id}`}
                className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1d345e] to-[#0b1322] p-5 text-center"
              >
                <span className="font-display text-2xl leading-tight text-white">{item.title}</span>
                <span className="mt-2 text-xs text-white/75">{item.year}</span>
              </div>
            )}
          </AnimatePresence>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070c16]/90 via-[#070c16]/25 to-transparent p-3">
            <span className="tabular-nums inline-flex rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-[#0e1626]">
              Cocok {item.matchScore}%
            </span>
          </div>
        </button>
      </div>
    </section>
  );
}
