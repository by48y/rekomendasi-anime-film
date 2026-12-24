import { motion } from 'motion/react';
import { Dice5, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { MOODS, TIME_SLOTS, YEAR_RANGES } from '../data/moods';
import type { FilterState, SortOption } from '../types/media';

interface FilterStripProps {
  filters: FilterState;
  genres: string[];
  totalResults: number;
  showAdvanced: boolean;
  onToggleAdvanced: () => void;
  onUpdate: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  onOpenRandomizer: () => void;
  isLiveSearching?: boolean;
}

const TYPE_OPTIONS: { id: FilterState['type']; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'anime', label: 'Anime' },
  { id: 'film', label: 'Film' },
];

const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'cocok', label: 'Paling cocok' },
  { id: 'rating', label: 'Rating tertinggi' },
  { id: 'populer', label: 'Terpopuler' },
  { id: 'terbaru', label: 'Terbaru' },
];

export function FilterStrip({
  filters,
  genres,
  totalResults,
  showAdvanced,
  onToggleAdvanced,
  onUpdate,
  onReset,
  onOpenRandomizer,
  isLiveSearching,
}: FilterStripProps) {
  const hasActiveFilter =
    filters.mood !== 'semua' ||
    filters.timeSlot !== 'semua' ||
    filters.type !== 'semua' ||
    filters.genre !== 'semua' ||
    filters.yearRange !== 'semua' ||
    filters.query.trim().length > 0;

  return (
    <section aria-label="Pilih suasana hati dan filter" className="flex flex-col gap-3">
      {/* Row 1: Mood Selector Strip */}
      <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => onUpdate({ mood: 'semua' })}
          className={`relative flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 ${
            filters.mood === 'semua'
              ? 'border-white/80 bg-[#f7f9fc] text-[#0f172a] font-semibold'
              : 'border-white/12 bg-white/[0.05] text-[#dce8f8] hover:bg-white/[0.11]'
          }`}
        >
          Semua mood
        </button>

        {MOODS.map((mood) => {
          const active = filters.mood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              onClick={() => onUpdate({ mood: active ? 'semua' : mood.id })}
              className={`relative flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 active:scale-[0.97] ${
                active
                  ? 'border-white/75 bg-[#f7f9fc] text-[#0f172a] font-semibold shadow-[0_8px_22px_rgba(0,0,0,0.28)]'
                  : 'border-white/12 bg-white/[0.05] text-[#dce8f8] hover:bg-white/[0.11]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: mood.dotColor,
                  boxShadow: active ? 'none' : `0 0 10px ${mood.dotColor}`,
                }}
              />
              {mood.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Row 2: Type segmented toggle + mobile search + quick controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Anime / Film / Semua */}
          <div
            role="tablist"
            aria-label="Jenis tontonan"
            className="inline-flex items-center rounded-full border border-white/12 bg-white/[0.05] p-1"
          >
            {TYPE_OPTIONS.map((opt) => {
              const active = filters.type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onUpdate({ type: opt.id })}
                  className={`relative h-8 rounded-full px-3.5 text-[12.5px] font-medium transition-colors duration-150 ${
                    active ? 'text-[#0e1626]' : 'text-[#c2d4eb] hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="type-pill-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-[#f7f9fc] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Time slot chips on tablet+ */}
          <div className="hidden items-center gap-1.5 sm:flex">
            {TIME_SLOTS.slice(1).map((slot) => {
              const active = filters.timeSlot === slot.id;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() =>
                    onUpdate({ timeSlot: active ? 'semua' : slot.id })
                  }
                  title={slot.hint}
                  className={`h-9 rounded-full border px-3 text-[12px] font-medium transition-colors duration-150 ${
                    active
                      ? 'border-[#82b2ff]/60 bg-[#235ce5]/28 text-white'
                      : 'border-white/10 bg-white/[0.04] text-[#b9cde6] hover:bg-white/[0.1] hover:text-white'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAdvanced}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors ${
              showAdvanced
                ? 'border-white/40 bg-white/16 text-white'
                : 'border-white/12 bg-white/[0.05] text-[#dce8f8] hover:bg-white/[0.11]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filter
          </button>

          <button
            type="button"
            onClick={onOpenRandomizer}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#f2b84b]/40 bg-[#f2b84b]/16 px-3.5 text-[12.5px] font-semibold text-[#ffd88a] transition-colors hover:bg-[#f2b84b]/26 active:scale-96"
          >
            <Dice5 className="h-3.5 w-3.5" />
            Acak
          </button>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset semua filter"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 text-[12px] text-[#b9cde6] hover:bg-white/[0.1] hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable advanced filters + mobile search */}
      {showAdvanced && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          className="glass-surface grid gap-3 rounded-2xl p-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="flex flex-col gap-1.5 text-[11.5px] font-medium text-[#b5c9e3]">
            Waktu luang
            <select
              value={filters.timeSlot}
              onChange={(e) => onUpdate({ timeSlot: e.target.value as FilterState['timeSlot'] })}
              className="h-10 rounded-xl border border-white/14 bg-[#0d1729] px-3 text-[13px] text-white outline-none focus:border-[#78a8ff]"
            >
              {TIME_SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} — {s.hint}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11.5px] font-medium text-[#b5c9e3]">
            Genre
            <select
              value={filters.genre}
              onChange={(e) => onUpdate({ genre: e.target.value })}
              className="h-10 rounded-xl border border-white/14 bg-[#0d1729] px-3 text-[13px] text-white outline-none focus:border-[#78a8ff]"
            >
              <option value="semua">Semua genre</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11.5px] font-medium text-[#b5c9e3]">
            Tahun rilis
            <select
              value={filters.yearRange}
              onChange={(e) => onUpdate({ yearRange: e.target.value })}
              className="h-10 rounded-xl border border-white/14 bg-[#0d1729] px-3 text-[13px] text-white outline-none focus:border-[#78a8ff]"
            >
              {YEAR_RANGES.map((yr) => (
                <option key={yr.id} value={yr.id}>
                  {yr.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11.5px] font-medium text-[#b5c9e3]">
            Urutkan
            <select
              value={filters.sortBy}
              onChange={(e) => onUpdate({ sortBy: e.target.value as SortOption })}
              className="h-10 rounded-xl border border-white/14 bg-[#0d1729] px-3 text-[13px] text-white outline-none focus:border-[#78a8ff]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </motion.div>
      )}

      {/* Result summary + subtle inline search indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[12.5px] text-[#a7bdd7]">
        <p className="tabular-nums">
          Menampilkan <strong className="font-semibold text-white">{totalResults}</strong> rekomendasi
          {filters.query.trim() ? ` untuk "${filters.query.trim()}"` : ''}
          {isLiveSearching ? ' · mencari judul baru dari API...' : ''}
        </p>

        {/* Quick mobile search pill when needed */}
        <div className="flex h-9 w-full items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3 sm:w-auto sm:hidden">
          <Search className="h-3.5 w-3.5 shrink-0 text-white/60" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => onUpdate({ query: e.target.value })}
            placeholder="Cari judul anime atau film..."
            aria-label="Cari judul anime atau film"
            className="w-full bg-transparent text-[13px] text-white placeholder:text-white/50 outline-none"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => onUpdate({ query: '' })}
              aria-label="Hapus pencarian"
              className="text-white/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
