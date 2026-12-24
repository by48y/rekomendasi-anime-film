import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark,
  ChevronLeft,
  Compass,
  Dice5,
  Film,
  Heart,
  Home,
  PanelLeftOpen,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { MOODS } from '../data/moods';
import type { MoodId, NavSection } from '../types/media';

interface GlassySidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  activeMood: MoodId;
  onSelectMood: (mood: MoodId) => void;
  moodCounts: Record<string, number>;
  favoritesCount: number;
  watchlistCount: number;
  watchedCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenSearchFocus: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenRandomizer: () => void;
  onToggleFilterBar: () => void;
  profileName: string;
  onRenameProfile: (name: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const NAV_ITEMS: { id: NavSection; label: string; railLabel: string; icon: typeof Home }[] = [
  { id: 'beranda', label: 'Beranda', railLabel: 'BERANDA', icon: Home },
  { id: 'jelajah', label: 'Jelajah', railLabel: 'JELAJAH', icon: Compass },
  { id: 'favorit', label: 'Favorit', railLabel: 'FAVORIT', icon: Heart },
  { id: 'tonton-nanti', label: 'Tonton Nanti', railLabel: 'ANTREAN', icon: Bookmark },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function ProgressRing({ percent }: { percent: number }) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <svg width="36" height="36" viewBox="0 0 36 36" className="shrink-0" aria-hidden="true">
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="rgba(255,255,255,0.06)"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="3"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="#F2B84B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform="rotate(-90 18 18)"
        style={{ transition: 'stroke-dashoffset 450ms cubic-bezier(0.23, 1, 0.32, 1)' }}
      />
    </svg>
  );
}

function ConcaveTopFillet() {
  return (
    <svg className="rail-fillet-top" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <path d="M14 0v14H0C7.732 14 14 7.732 14 0z" />
    </svg>
  );
}

function ConcaveBottomFillet() {
  return (
    <svg className="rail-fillet-bottom" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <path d="M14 14V0H0c7.732 0 14 6.268 14 14z" />
    </svg>
  );
}

function SidebarContent({
  activeSection,
  onSelectSection,
  activeMood,
  onSelectMood,
  moodCounts,
  favoritesCount,
  watchlistCount,
  watchedCount,
  searchQuery,
  onSearchChange,
  onOpenSearchFocus,
  collapsed,
  onToggleCollapse,
  onOpenRandomizer,
  onToggleFilterBar,
  profileName,
  onRenameProfile,
  isMobileDrawer,
  onCloseMobile,
  searchInputRef,
}: GlassySidebarProps & { isMobileDrawer?: boolean }) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profileName);
  const localSearchRef = useRef<HTMLInputElement | null>(null);
  const effectiveSearchRef = searchInputRef ?? localSearchRef;

  const isExpanded = isMobileDrawer || !collapsed;
  const activeNavObj = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const progressTotal = Math.max(1, watchlistCount + watchedCount);
  const progressPct = watchlistCount + watchedCount === 0 ? 0 : Math.round((watchedCount / progressTotal) * 100);

  const commitName = () => {
    const cleaned = draftName.trim();
    if (cleaned) onRenameProfile(cleaned.slice(0, 22));
    else setDraftName(profileName);
    setEditingName(false);
  };

  if (!isExpanded) {
    // Collapsed slim frosted glass capsule dock (exact inspiration from reference collapsed state)
    return (
      <div className="glass-sidebar flex h-full w-[70px] flex-col items-center justify-between px-2 py-3.5 text-[#f4f7fb]">
        <div className="relative z-10 flex flex-col items-center gap-2.5">
          {/* Expand toggle */}
          <div className="group relative">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Perluas sidebar"
              className="glass-inner-pill glass-hover flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform duration-150 active:scale-95"
            >
              <PanelLeftOpen className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>
            <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
              Perluas <span className="ml-1 text-white/55">Ctrl+B</span>
            </span>
          </div>

          {/* Search trigger */}
          <div className="group relative">
            <button
              type="button"
              onClick={() => {
                onToggleCollapse();
                window.setTimeout(() => effectiveSearchRef.current?.focus(), 220);
              }}
              aria-label="Cari judul"
              className="glass-hover flex h-10 w-10 items-center justify-center rounded-full text-[#cfe0f5] transition-colors duration-150 active:scale-95"
            >
              <Search className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </button>
            <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
              Cari <span className="ml-1 text-white/55">Ctrl+K</span>
            </span>
          </div>

          {/* Nav icons */}
          <nav aria-label="Navigasi utama" className="mt-1 flex flex-col items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const badgeCount =
                item.id === 'favorit'
                  ? favoritesCount
                  : item.id === 'tonton-nanti'
                    ? watchlistCount
                    : 0;
              return (
                <div key={item.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    aria-label={item.label}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 active:scale-95 ${
                      isActive
                        ? 'bg-[#f7f9fc] text-[#0f172a] shadow-[0_6px_18px_rgba(255,255,255,0.22)]'
                        : 'text-[#c2d4eb] glass-hover'
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px]" strokeWidth={isActive ? 2.2 : 1.8} />
                    {badgeCount > 0 && !isActive && (
                      <span
                        className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#f2b84b] ring-2 ring-[#101c32]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
                    {item.label}
                    {badgeCount > 0 ? ` (${badgeCount})` : ''}
                  </span>
                </div>
              );
            })}
          </nav>

          <div className="my-1.5 h-px w-7 bg-white/12" />

          {/* Mood colored status dots */}
          <div className="flex flex-col items-center gap-1.5">
            {MOODS.map((mood) => {
              const selected = activeMood === mood.id;
              return (
                <div key={mood.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => onSelectMood(selected ? 'semua' : mood.id)}
                    aria-label={`Mood ${mood.shortLabel}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform duration-150 active:scale-90 ${
                      selected
                        ? 'border-white/55 bg-white/18 scale-110'
                        : 'border-white/10 bg-white/[0.04] hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: mood.dotColor,
                        boxShadow: `0 0 10px ${mood.dotColor}`,
                      }}
                    />
                  </button>
                  <span className="pointer-events-none absolute left-12 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
                    {mood.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: random ring + avatar */}
        <div className="relative z-10 flex flex-col items-center gap-2.5 pt-3">
          <div className="group relative">
            <button
              type="button"
              onClick={onOpenRandomizer}
              aria-label="Acak rekomendasi"
              className="relative flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-150 active:scale-95"
            >
              <ProgressRing percent={progressPct || 64} />
              <Sparkles className="absolute h-3.5 w-3.5 text-[#f2b84b]" strokeWidth={2} />
            </button>
            <span className="pointer-events-none absolute left-14 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#0b1322]/95 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100">
              Acak satu tontonan
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={`Profil ${profileName}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#f8c387] to-[#e98552] text-xs font-bold text-[#1f130a] shadow-md transition-transform duration-150 active:scale-95"
          >
            {getInitials(profileName)}
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-[#34c77b] ring-2 ring-[#0c1424]" />
          </button>
        </div>
      </div>
    );
  }

  // Expanded Dual-Pane Frosted Glass Capsule + Integrated Pure-White Contextual Rail
  return (
    <div className="glass-sidebar flex h-full w-[268px] overflow-hidden p-2.5 text-[#f4f7fb]">
      {/* Left main frosted glass pane */}
      <div className="no-scrollbar relative z-10 flex min-w-0 flex-1 flex-col justify-between overflow-y-auto pr-0">
        <div className="flex flex-col gap-3">
          {/* Brand header */}
          <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectSection('beranda');
                onSelectMood('semua');
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <span className="glass-inner-pill flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white">
                <Film className="h-[17px] w-[17px]" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[15px] font-semibold tracking-tight text-white">
                  SoraKino
                </span>
                <span className="block truncate text-[11px] text-[#bfd3ec]/80">
                  Kurasi malam
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={isMobileDrawer ? onCloseMobile : onToggleCollapse}
              aria-label={isMobileDrawer ? 'Tutup menu' : 'Ciutkan sidebar'}
              className={`flex shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 transition-colors duration-150 hover:bg-white/20 active:scale-95 ${
                isMobileDrawer ? 'h-9 w-9' : 'h-7 w-7'
              }`}
            >
              {isMobileDrawer ? (
                <X className="h-4 w-4" strokeWidth={2.2} />
              ) : (
                <ChevronLeft className="h-4 w-4" strokeWidth={2.1} />
              )}
            </button>
          </div>

          {/* Search input pill */}
          <div className="px-0.5 pr-2">
            <div className="glass-inner-pill flex h-9 items-center gap-2 rounded-full px-3 focus-within:border-white/35">
              <Search className="h-3.5 w-3.5 shrink-0 text-white/65" strokeWidth={2} />
              <input
                ref={effectiveSearchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={onOpenSearchFocus}
                placeholder="Cari judul..."
                aria-label="Cari anime atau film"
                className="w-full min-w-0 bg-transparent text-[12.5px] text-white placeholder:text-[#c7d8ee]/70 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Hapus pencarian"
                  className="text-white/60 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden shrink-0 rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/65 sm:inline-block">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>

          {/* Primary Navigation Stack — active item bridges directly into white rail */}
          <nav aria-label="Navigasi utama" className="flex flex-col gap-1.5 pt-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const badgeCount =
                item.id === 'favorit'
                  ? favoritesCount
                  : item.id === 'tonton-nanti'
                    ? watchlistCount
                    : 0;

              return (
                <div key={item.id} className="relative">
                  {isActive ? (
                    <motion.button
                      layoutId={isMobileDrawer ? 'active-nav-mobile' : 'active-nav-desktop'}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      aria-current="page"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="rail-active-bridge relative z-20 flex h-10 w-[calc(100%+2px)] items-center justify-between gap-2 pl-3.5 pr-3 text-[13px] font-semibold text-[#0f172a]"
                    >
                      <ConcaveTopFillet />
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-[#0f172a]" strokeWidth={2.2} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span className="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0f172a]/10 px-1.5 text-[11px] font-semibold text-[#0f172a]">
                          {badgeCount}
                        </span>
                      )}
                      <ConcaveBottomFillet />
                    </motion.button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      className="glass-inner-pill glass-hover mr-2 flex h-10 w-[calc(100%-8px)] items-center justify-between gap-2 rounded-2xl px-3.5 text-[13px] font-medium text-white/90 transition-colors duration-150 active:scale-[0.98]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-white/75" strokeWidth={1.85} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badgeCount > 0 && (
                        <span className="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f2b84b] px-1.5 text-[11px] font-bold text-[#151208]">
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Mood quick-list (mirrors PROJECTS list from reference) */}
          <div className="mt-1 flex flex-col gap-1.5 pr-2">
            <div className="flex items-center justify-between px-1.5">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#a9c0dc]/75">
                Suasana Hati
              </span>
              {activeMood !== 'semua' && (
                <button
                  type="button"
                  onClick={() => onSelectMood('semua')}
                  className="text-[10.5px] font-medium text-white/60 transition-colors hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex flex-col gap-1">
              {MOODS.map((mood) => {
                const selected = activeMood === mood.id;
                const count = moodCounts[mood.id] || 0;
                return (
                  <button
                    key={mood.id}
                    type="button"
                    onClick={() => {
                      onSelectMood(selected ? 'semua' : mood.id);
                      if (isMobileDrawer) onCloseMobile();
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 text-[11.5px] transition-colors duration-150 ${
                      isMobileDrawer ? 'min-h-9' : 'h-7'
                    } ${
                      selected
                        ? 'border border-white/24 bg-white/14 font-semibold text-white'
                        : 'border border-white/[0.06] bg-white/[0.03] text-white/85 hover:bg-white/[0.09]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[4px]"
                        style={{
                          backgroundColor: mood.dotColor,
                          boxShadow: selected ? `0 0 10px ${mood.dotColor}` : 'none',
                        }}
                      />
                      <span className="truncate">{mood.shortLabel}</span>
                    </span>
                    <span className="tabular-nums rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-white/75">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Watch progress card + local profile */}
        <div className="mt-3 flex flex-col gap-2.5 pr-2">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2">
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative flex items-center justify-center">
                <ProgressRing percent={progressPct} />
                <Sparkles className="absolute h-3.5 w-3.5 text-[#f2b84b]" strokeWidth={2} />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[12px] font-semibold text-white">Pilih cepat</p>
                <p className="tabular-nums truncate text-[10.5px] text-[#9eb4cf]">
                  {watchedCount} selesai
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenRandomizer();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="shrink-0 rounded-full bg-[#f2b84b] px-3 py-1.5 text-[11px] font-bold text-[#141008] transition-transform duration-150 hover:brightness-105 active:scale-95"
            >
              Acak
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f8c387] to-[#e98552] text-[11px] font-bold text-[#1f130a]">
                {getInitials(profileName)}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#34c77b] ring-2 ring-[#0c1424]" />
              </div>
              <div className="min-w-0 leading-tight">
                {editingName ? (
                  <input
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={commitName}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitName();
                      if (e.key === 'Escape') {
                        setDraftName(profileName);
                        setEditingName(false);
                      }
                    }}
                    className="w-28 rounded bg-white/15 px-1.5 py-0.5 text-[12px] font-semibold text-white outline-none"
                    aria-label="Ubah nama tampilan"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profileName);
                      setEditingName(true);
                    }}
                    className="block truncate text-left text-[12.5px] font-semibold text-white hover:underline"
                    title="Klik untuk ubah nama"
                  >
                    {profileName}
                  </button>
                )}
                <p className="truncate text-[10.5px] text-[#92aac9]">Tersimpan lokal</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Integrated Right White Contextual Rail */}
      <aside
        aria-label="Aksi cepat"
        className={`relative z-10 flex shrink-0 flex-col items-center justify-between rounded-[22px] bg-[#f7f9fc] py-2 text-[#475569] shadow-[inset_1px_0_0_rgba(255,255,255,0.9)] ${
          isMobileDrawer ? 'w-[44px]' : 'w-[40px]'
        }`}
      >
        <div className="flex flex-col items-center gap-2.5">
          {/* Primary cobalt blue top square tile */}
          <button
            type="button"
            onClick={() => {
              onOpenRandomizer();
              if (isMobileDrawer) onCloseMobile();
            }}
            aria-label="Acak rekomendasi tontonan"
            title="Acak satu rekomendasi"
            className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#235ce5] text-white shadow-[0_6px_14px_rgba(35,92,229,0.35)] transition-transform duration-150 hover:scale-105 active:scale-95 lg:h-8 lg:w-8 lg:rounded-[11px]"
          >
            <Dice5 className="h-4 w-4" strokeWidth={2.1} />
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectMood('semua');
              onSelectSection('jelajah');
              if (isMobileDrawer) onCloseMobile();
            }}
            aria-label="Reset suasana hati"
            title="Semua suasana hati"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5b6b82] transition-colors hover:bg-[#e8eef7] hover:text-[#0f172a] lg:h-7 lg:w-7"
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleFilterBar();
              if (isMobileDrawer) onCloseMobile();
            }}
            aria-label="Buka atau fokus filter"
            title="Atur filter genre dan tahun"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5b6b82] transition-colors hover:bg-[#e8eef7] hover:text-[#0f172a] lg:h-7 lg:w-7"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>

        {/* Rotated uppercase section label mirroring reference */}
        <span
          aria-hidden="true"
          className="vertical-rail-label select-none pb-2 text-[9.5px] font-semibold tracking-[0.26em] text-[#94a3b8]"
        >
          {activeNavObj.railLabel}
        </span>
      </aside>
    </div>
  );
}

export function GlassySidebar(props: GlassySidebarProps) {
  useEffect(() => {
    if (!props.mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [props.mobileOpen, props.onCloseMobile]);

  const mobileDrawer =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {props.mobileOpen && (
              <div
                className="fixed inset-0 z-[100] lg:hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Menu navigasi"
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={props.onCloseMobile}
                  className="absolute inset-0 bg-[#040812]/78 backdrop-blur-sm"
                />
                <motion.div
                  initial={{ x: '-100%', opacity: 0.85 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: '-100%', opacity: 0.85 }}
                  transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
                  className="absolute inset-y-3 left-3 flex"
                >
                  <SidebarContent {...props} isMobileDrawer />
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      {/* Desktop persistent floating glassy pill */}
      <div
        className="hidden lg:sticky lg:top-4 lg:flex lg:h-[calc(100dvh-2rem)] lg:shrink-0"
        style={{
          transition: 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
      >
        <SidebarContent {...props} />
      </div>

      {/* Mobile slide-over glassy drawer rendered outside stacking context */}
      {mobileDrawer}
    </>
  );
}
