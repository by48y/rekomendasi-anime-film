import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bookmark, Check, CheckCircle2, ExternalLink, Heart, Play, Star, X } from 'lucide-react';
import type { MediaItem, RankedMedia } from '../types/media';
import { formatDuration } from '../utils/recommend';

interface DetailModalProps {
  item: RankedMedia | null;
  similar: MediaItem[];
  isFavorite: boolean;
  isWatchlisted: boolean;
  isWatched: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleWatchlist: (id: string) => void;
  onToggleWatched: (id: string) => void;
  onPickSimilar: (item: MediaItem) => void;
}

export function DetailModal({
  item,
  similar,
  isFavorite,
  isWatchlisted,
  isWatched,
  onClose,
  onToggleFavorite,
  onToggleWatchlist,
  onToggleWatched,
  onPickSimilar,
}: DetailModalProps) {
  const [posterBroken, setPosterBroken] = useState(false);
  const [backdropBroken, setBackdropBroken] = useState(false);
  const [brokenSimilarIds, setBrokenSimilarIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setPosterBroken(false);
    setBackdropBroken(false);
    setBrokenSimilarIds(new Set());
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [item, onClose]);

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${item.title}`}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#040812]/78 backdrop-blur-sm"
          />

          {/* Modal / Mobile bottom sheet */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
            className="relative z-10 max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] border border-white/16 bg-[#0b1322] shadow-[0_32px_80px_rgba(0,0,0,0.68)] sm:rounded-[28px]"
          >
            {/* Banner backdrop */}
            <div className="relative h-44 w-full overflow-hidden sm:h-52">
              {(item.banner || item.poster) && !backdropBroken ? (
                <img
                  src={item.banner || item.poster}
                  alt=""
                  aria-hidden="true"
                  onError={() => setBackdropBroken(true)}
                  className="h-full w-full object-cover opacity-55 blur-[4px] scale-105"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1322] via-[#0b1322]/50 to-[#0b1322]/25" />

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup detail"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#080f1c]/82 text-white backdrop-blur-sm transition-colors hover:bg-[#080f1c] active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="-mt-24 relative z-10 px-5 pb-6 sm:px-7 sm:pb-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
                <div className="aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#111c30] shadow-2xl sm:w-36">
                  {!posterBroken ? (
                    <img
                      src={item.poster}
                      alt={`Poster ${item.title}`}
                      onError={() => setPosterBroken(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1d345e] to-[#0d1627] p-3 text-center">
                      <span className="font-display text-lg leading-tight text-white">{item.title}</span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-full bg-white/12 px-2.5 py-0.5 font-semibold text-white">
                      {item.format}
                    </span>
                    <span className="tabular-nums inline-flex items-center gap-1 rounded-full bg-[#f2b84b]/18 px-2.5 py-0.5 font-semibold text-[#ffd37d]">
                      <Star className="h-3.5 w-3.5 fill-[#f2b84b] text-[#f2b84b]" />
                      {item.rating.toFixed(1)}
                    </span>
                    <span className="tabular-nums text-[#b8cde6]">{item.year}</span>
                    <span className="text-[#b8cde6]">{formatDuration(item)}</span>
                  </div>

                  <h2 className="font-display mt-2 text-[34px] leading-[1.02] text-white sm:text-[42px]">
                    {item.title}
                  </h2>

                  {item.originalTitle && item.originalTitle !== item.title && (
                    <p className="mt-0.5 text-[13px] text-[#9eb5d1]">{item.originalTitle}</p>
                  )}

                  <p className="mt-1.5 text-[12.5px] text-[#b4c9e2]">
                    {item.type === 'anime' ? 'Studio' : 'Sutradara'}:{' '}
                    <span className="font-medium text-white">{item.creator}</span>
                  </p>
                </div>
              </div>

              {/* Genres */}
              <div className="mt-5 flex flex-wrap gap-1.5">
                {item.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1 text-[12px] text-[#dce8f8]"
                  >
                    {g}
                  </span>
                ))}
              </div>

              {/* Why it matches */}
              <div className="mt-4 rounded-2xl border border-[#f2b84b]/24 bg-[#f2b84b]/[0.08] p-3.5 text-[13px] leading-[1.55] text-[#f8eed6]">
                <span className="font-semibold text-[#ffd37d]">Kenapa cocok dengan pilihanmu: </span>
                {item.matchReason}
              </div>

              {/* Synopsis */}
              <div className="mt-5">
                <h3 className="text-[13px] font-semibold text-white">Sinopsis</h3>
                <p className="mt-1.5 max-w-[68ch] text-[14px] leading-[1.68] text-[#cbd9ec]">
                  {item.synopsis}
                </p>
              </div>

              {/* Primary actions */}
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(item.id)}
                  className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-[13px] font-semibold transition-colors active:scale-96 ${
                    isWatchlisted
                      ? 'bg-[#f2b84b] text-[#171209]'
                      : 'bg-[#f7f9fc] text-[#0f172a] hover:bg-white'
                  }`}
                >
                  {isWatchlisted ? <Check className="h-4 w-4" strokeWidth={2.4} /> : <Bookmark className="h-4 w-4" />}
                  {isWatchlisted ? 'Ada di antrean' : 'Tonton nanti'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(item.id)}
                  className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors active:scale-96 ${
                    isFavorite
                      ? 'border-[#eb6b97]/60 bg-[#eb6b97]/22 text-[#ff9ec0]'
                      : 'border-white/16 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-[#ff9ec0]' : ''}`} />
                  {isFavorite ? 'Difavoritkan' : 'Favorit'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatched(item.id)}
                  className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors active:scale-96 ${
                    isWatched
                      ? 'border-[#34c77b]/60 bg-[#34c77b]/20 text-[#96f0be]'
                      : 'border-white/16 bg-white/[0.06] text-white hover:bg-white/[0.12]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isWatched ? 'Sudah ditonton' : 'Tandai selesai'}
                </button>

                {item.trailerUrl && (
                  <a
                    href={item.trailerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/16 bg-white/[0.06] px-4 text-[13px] font-medium text-white hover:bg-white/[0.12]"
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    Trailer
                  </a>
                )}

                {item.externalUrl && (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-[#b5cae4] hover:text-white"
                  >
                    Info sumber
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {/* Similar picks */}
              {similar.length > 0 && (
                <div className="mt-7 border-t border-white/10 pt-5">
                  <h3 className="mb-3 text-[13px] font-semibold text-white">Serupa yang mungkin cocok</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {similar.map((sim) => (
                      <button
                        key={sim.id}
                        type="button"
                        onClick={() => onPickSimilar(sim)}
                        className="group flex flex-col gap-1.5 text-left"
                      >
                        <div className="aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#121e33]">
                          {!brokenSimilarIds.has(sim.id) ? (
                            <img
                              src={sim.poster}
                              alt={`Poster ${sim.title}`}
                              loading="lazy"
                              onError={() =>
                                setBrokenSimilarIds((prev) => new Set(prev).add(sim.id))
                              }
                              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#182946] p-2 text-center text-[11px] text-white/80">
                              {sim.title}
                            </div>
                          )}
                        </div>
                        <span className="line-clamp-1 text-[12px] font-medium text-white group-hover:text-[#ffd37d]">
                          {sim.title}
                        </span>
                        <span className="tabular-nums text-[11px] text-[#9eb5d1]">
                          {sim.year} · ★ {sim.rating.toFixed(1)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
