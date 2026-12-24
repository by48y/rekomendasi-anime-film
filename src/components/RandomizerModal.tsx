import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bookmark, Check, Dice5, Eye, Star, X } from 'lucide-react';
import type { RankedMedia } from '../types/media';
import { formatDurationClean } from '../utils/recommend';

interface RandomizerModalProps {
  open: boolean;
  pool: RankedMedia[];
  watchlist: string[];
  onClose: () => void;
  onOpenDetail: (item: RankedMedia) => void;
  onToggleWatchlist: (id: string) => void;
}

export function RandomizerModal({
  open,
  pool,
  watchlist,
  onClose,
  onOpenDetail,
  onToggleWatchlist,
}: RandomizerModalProps) {
  const [picked, setPicked] = useState<RankedMedia | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [posterBroken, setPosterBroken] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setPosterBroken(false);
  }, [picked?.id]);

  const runSpin = useCallback(() => {
    if (!pool.length) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || pool.length === 1) {
      setPicked(pool[Math.floor(Math.random() * pool.length)]);
      setSpinning(false);
      return;
    }

    setSpinning(true);
    let step = 0;
    const totalSteps = 10;

    const tick = () => {
      const candidate = pool[Math.floor(Math.random() * pool.length)];
      setPicked(candidate);
      step += 1;
      if (step < totalSteps) {
        const delay = 55 + step * 18;
        timerRef.current = window.setTimeout(tick, delay);
      } else {
        setSpinning(false);
      }
    };
    tick();
  }, [pool]);

  useEffect(() => {
    if (open) runSpin();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [open, runSpin]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  const isSaved = picked ? watchlist.includes(picked.id) : false;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Acak rekomendasi tontonan"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#040812]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="glass-sidebar relative z-10 w-full max-w-md overflow-hidden p-5 sm:p-6"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-white">
                  {spinning ? 'Memilihkan tontonan...' : 'Rekomendasi acak untukmu'}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup jendela acak"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/85 transition-colors hover:bg-white/20 active:scale-95"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {picked ? (
                <div className="mt-4 flex flex-col items-center text-center">
                  <motion.div
                    key={picked.id}
                    initial={{ scale: 0.96, opacity: 0.6 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                    className="aspect-[2/3] w-44 overflow-hidden rounded-[20px] border border-white/22 bg-[#121e33] shadow-[0_18px_42px_rgba(0,0,0,0.5)]"
                  >
                    {!posterBroken ? (
                      <img
                        src={picked.poster}
                        alt={`Poster ${picked.title}`}
                        onError={() => setPosterBroken(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1d345e] to-[#0d1627] p-4 text-center">
                        <span className="font-display text-2xl leading-tight text-white">{picked.title}</span>
                      </div>
                    )}
                  </motion.div>

                  <h3 className="font-display mt-4 text-[30px] leading-[1.06] text-white">
                    {picked.title}
                  </h3>

                  <div className="mt-1.5 flex items-center justify-center gap-2 text-[12px] text-[#bfd3ec]">
                    <span>{picked.format}</span>
                    <span className="tabular-nums inline-flex items-center gap-1 font-semibold text-[#ffd37d]">
                      <Star className="h-3.5 w-3.5 fill-[#f2b84b] text-[#f2b84b]" />
                      {picked.rating.toFixed(1)}
                    </span>
                    <span className="tabular-nums">{picked.year}</span>
                    <span>{formatDurationClean(picked)}</span>
                  </div>

                  <p className="mt-3 line-clamp-3 text-[12.5px] leading-[1.55] text-[#cbd9ec]">
                    {picked.matchReason}
                  </p>

                  <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={spinning}
                      onClick={() => {
                        onClose();
                        onOpenDetail(picked);
                      }}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#f7f9fc] px-4 text-[13px] font-semibold text-[#0e1626] disabled:opacity-60"
                    >
                      <Eye className="h-4 w-4" />
                      Detail
                    </button>

                    <button
                      type="button"
                      disabled={spinning}
                      onClick={() => onToggleWatchlist(picked.id)}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-full border px-4 text-[13px] font-medium disabled:opacity-60 ${
                        isSaved
                          ? 'border-[#f2b84b]/60 bg-[#f2b84b]/24 text-[#ffe0a0]'
                          : 'border-white/18 bg-white/[0.08] text-white'
                      }`}
                    >
                      {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      {isSaved ? 'Tersimpan' : 'Simpan'}
                    </button>

                    <button
                      type="button"
                      onClick={runSpin}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#f2b84b]/45 bg-[#f2b84b]/18 px-4 text-[13px] font-semibold text-[#ffd88a]"
                    >
                      <Dice5 className="h-4 w-4" />
                      Acak lagi
                    </button>
                  </div>
                </div>
              ) : (
                <p className="py-10 text-center text-sm text-[#b4c8e0]">
                  Tidak ada tontonan yang cocok dengan filter saat ini. Coba reset filter.
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
