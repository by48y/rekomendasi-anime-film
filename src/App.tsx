import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { AlertCircle, Bookmark, Heart, RotateCcw, Search, Sparkles } from 'lucide-react';
import seedData from './data/seedCatalog.json';
import { MOOD_BY_ID, MOODS } from './data/moods';
import { useLocalLibrary } from './hooks/useLocalLibrary';
import {
  hasTmdbKey,
  mergeCatalog,
  searchAnimeLive,
  searchMoviesLive,
} from './services/mediaApi';
import type { FilterState, MediaItem, NavSection, RankedMedia } from './types/media';
import { extractGenres, filterAndRank, findSimilar } from './utils/recommend';
import { computeSimilarToFavorites } from './utils/similarity';
import { GlassySidebar } from './components/GlassySidebar';
import { SpotlightHero } from './components/SpotlightHero';
import { FilterStrip } from './components/FilterStrip';
import { SimilarFavorites } from './components/SimilarFavorites';
import { MediaCard } from './components/MediaCard';
import { DetailModal } from './components/DetailModal';
import { RandomizerModal } from './components/RandomizerModal';
import { MobileBottomNav, MobileHeader } from './components/MobileNav';

gsap.registerPlugin(useGSAP);

const INITIAL_FILTERS: FilterState = {
  mood: 'semua',
  timeSlot: 'semua',
  type: 'semua',
  genre: 'semua',
  yearRange: 'semua',
  sortBy: 'cocok',
  query: '',
};

const SEED_ITEMS = seedData.items as MediaItem[];

export default function App() {
  const appRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [catalog, setCatalog] = useState<MediaItem[]>(SEED_ITEMS);
  const [section, setSection] = useState<NavSection>('beranda');
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [randomizerOpen, setRandomizerOpen] = useState(false);
  const [isLiveSearching, setIsLiveSearching] = useState(false);
  const [liveSearchError, setLiveSearchError] = useState<string | null>(null);
  const [searchRetryTick, setSearchRetryTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const {
    favorites,
    watchlist,
    watched,
    profileName,
    setProfileName,
    sidebarCollapsed,
    setSidebarCollapsed,
    toggleFavorite,
    toggleWatchlist,
    toggleWatched,
  } = useLocalLibrary();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const handleToggleFavorite = useCallback(
    (id: string) => {
      const exists = favorites.includes(id);
      toggleFavorite(id);
      showToast(exists ? 'Dihapus dari Favorit' : 'Disimpan ke Favorit');
    },
    [favorites, toggleFavorite, showToast]
  );

  const handleToggleWatchlist = useCallback(
    (id: string) => {
      const exists = watchlist.includes(id);
      toggleWatchlist(id);
      showToast(exists ? 'Dihapus dari Tonton Nanti' : 'Masuk daftar Tonton Nanti');
    },
    [watchlist, toggleWatchlist, showToast]
  );

  const handleToggleWatched = useCallback(
    (id: string) => {
      const exists = watched.includes(id);
      toggleWatched(id);
      showToast(exists ? 'Ditandai belum selesai' : 'Ditandai selesai ditonton');
    },
    [watched, toggleWatched, showToast]
  );

  // One-time orchestrated entrance using GSAP (respects prefers-reduced-motion)
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.hero-stage', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: appRef }
  );

  // Hash deep-link sync so card detail links survive refresh on GitHub Pages
  useEffect(() => {
    const syncFromHash = () => {
      const m = window.location.hash.match(/^#\/detail\/(.+)$/);
      if (m) setSelectedItemId(decodeURIComponent(m[1]));
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  useEffect(() => {
    const targetHash = selectedItemId ? `#/detail/${encodeURIComponent(selectedItemId)}` : '';
    if (selectedItemId && window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    } else if (!selectedItemId && window.location.hash.startsWith('#/detail/')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [selectedItemId]);

  // Keyboard shortcuts (Ctrl/Cmd+K search focus, Ctrl/Cmd+B sidebar collapse)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.innerWidth < 1024) {
          setMobileDrawerOpen(true);
          window.setTimeout(() => searchInputRef.current?.focus(), 200);
        } else {
          if (sidebarCollapsed) setSidebarCollapsed(false);
          window.setTimeout(() => searchInputRef.current?.focus(), 160);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b' && window.innerWidth >= 1024) {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarCollapsed, setSidebarCollapsed]);

  // Debounced live search via public APIs (AniList / Jikan + TMDB or Wikipedia)
  useEffect(() => {
    const q = filters.query.trim();
    if (q.length < 3) {
      setIsLiveSearching(false);
      setLiveSearchError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsLiveSearching(true);
      setLiveSearchError(null);
      try {
        const [animeRes, movieRes] = await Promise.all([
          filters.type === 'film'
            ? Promise.resolve({ items: [] as MediaItem[], failed: false, sourceLabel: 'AniList' })
            : searchAnimeLive(q),
          filters.type === 'anime'
            ? Promise.resolve({ items: [] as MediaItem[], failed: false, sourceLabel: 'Wikipedia' })
            : searchMoviesLive(q),
        ]);
        if (cancelled) return;

        const mergedLive = [...movieRes.items, ...animeRes.items];
        if (mergedLive.length > 0) {
          setCatalog((prev) => mergeCatalog(prev, mergedLive));
        }

        const failedSources: string[] = [];
        if (animeRes.failed) failedSources.push(animeRes.sourceLabel);
        if (movieRes.failed) failedSources.push(movieRes.sourceLabel);
        if (failedSources.length > 0) {
          const allTokens = failedSources
            .flatMap((s) => s.split(/\s*&\s*/))
            .filter(Boolean);
          const listLabel =
            allTokens.length <= 1
              ? allTokens.join('')
              : allTokens.length === 2
                ? `${allTokens[0]} dan ${allTokens[1]}`
                : `${allTokens.slice(0, -1).join(', ')}, dan ${allTokens[allTokens.length - 1]}`;
          setLiveSearchError(
            `Pencarian langsung dari ${listLabel} gagal dimuat. Menampilkan hasil katalog lokal.`
          );
        }
      } finally {
        if (!cancelled) setIsLiveSearching(false);
      }
    }, 450);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filters.query, filters.type, searchRetryTick]);

  const updateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const genres = useMemo(() => extractGenres(catalog), [catalog]);

  const moodCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const mood of MOODS) {
      counts[mood.id] = catalog.filter((i) => i.moods.includes(mood.id)).length;
    }
    return counts;
  }, [catalog]);

  const rankedAll = useMemo(() => filterAndRank(catalog, filters), [catalog, filters]);

  const displayItems = useMemo<RankedMedia[]>(() => {
    if (section === 'favorit') {
      const favItems = catalog.filter((i) => favorites.includes(i.id));
      return filterAndRank(favItems, filters);
    }
    if (section === 'tonton-nanti') {
      const watchItems = catalog.filter((i) => watchlist.includes(i.id));
      return filterAndRank(watchItems, filters);
    }
    return rankedAll;
  }, [section, catalog, favorites, watchlist, filters, rankedAll]);

  const tasteProfile = useMemo(
    () => computeSimilarToFavorites(catalog, favorites, watchlist, 4),
    [catalog, favorites, watchlist]
  );

  const hasFilterBlockingSaved =
    (section === 'favorit' && favorites.length > 0 && displayItems.length === 0) ||
    (section === 'tonton-nanti' && watchlist.length > 0 && displayItems.length === 0);

  const spotlightItem = useMemo<RankedMedia | null>(() => {
    if (section !== 'beranda') return null;
    return rankedAll[0] ?? null;
  }, [section, rankedAll]);

  const gridItems = useMemo<RankedMedia[]>(() => {
    if (section === 'beranda' && spotlightItem && !filters.query.trim()) {
      return displayItems.filter((i) => i.id !== spotlightItem.id);
    }
    return displayItems;
  }, [section, spotlightItem, displayItems, filters.query]);

  const selectedItem = useMemo<RankedMedia | null>(() => {
    if (!selectedItemId) return null;
    const rankedMatch = displayItems.find((i) => i.id === selectedItemId) ?? rankedAll.find((i) => i.id === selectedItemId);
    if (rankedMatch) return rankedMatch;
    const raw = catalog.find((i) => i.id === selectedItemId);
    if (!raw) return null;
    return { ...raw, matchScore: Math.min(98, Math.round(raw.rating * 10 + 4)), matchReason: raw.reason };
  }, [selectedItemId, displayItems, rankedAll, catalog]);

  const similarItems = useMemo(
    () => (selectedItem ? findSimilar(selectedItem, catalog, 4) : []),
    [selectedItem, catalog]
  );

  const activeMoodObj = filters.mood !== 'semua' ? MOOD_BY_ID[filters.mood] : null;
  const moodWashBg = activeMoodObj
    ? `radial-gradient(50% 60% at 24% 12%, ${activeMoodObj.glowColor}, transparent 70%)`
    : 'radial-gradient(50% 60% at 24% 12%, rgba(56, 114, 198, 0.2), transparent 70%)';

  const sectionTitle =
    section === 'favorit'
      ? 'Favoritmu'
      : section === 'tonton-nanti'
        ? 'Daftar Tonton Nanti'
        : section === 'jelajah'
          ? 'Jelajah Katalog'
          : activeMoodObj
            ? `Untuk suasana ${activeMoodObj.shortLabel.toLowerCase()}`
            : 'Rekomendasi Pilihan';

  const sectionSubtitle =
    section === 'favorit'
      ? 'Anime dan film yang kamu beri tanda suka, tersimpan aman di browser ini.'
      : section === 'tonton-nanti'
        ? 'Antrean pribadi untuk menemani malam santai atau akhir pekan berikutnya.'
        : section === 'jelajah'
          ? 'Filter bebas berdasarkan suasana hati, durasi luang, genre, dan tahun rilis.'
          : activeMoodObj
            ? activeMoodObj.tagline
            : 'Kurasi gabungan anime dan film populer dengan poster dan rating asli.';

  const openSearchFocus = () => {
    if (section === 'favorit' || section === 'tonton-nanti') {
      // keep user in section so they can filter their saved list too
    }
  };

  return (
    <div ref={appRef} className="relative min-h-dvh w-full text-[#f4f7fb]">
      {/* Atmospheric starry backdrop */}
      <div className="atmosphere-bg" aria-hidden="true" />
      <div className="atmosphere-stars" aria-hidden="true" />
      <div
        className="atmosphere-mood-wash"
        style={{ background: moodWashBg }}
        aria-hidden="true"
      />

      {/* Mobile floating frosted top bar */}
      <div className="relative z-20 pt-2.5 lg:hidden">
        <MobileHeader
          onOpenDrawer={() => setMobileDrawerOpen(true)}
          onFocusSearch={() => {
            setMobileDrawerOpen(true);
            window.setTimeout(() => searchInputRef.current?.focus(), 200);
          }}
        />
      </div>

      {/* Main app layout: Floating Glassy Sidebar + Fluid Cinema Canvas */}
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[1480px] gap-4 px-3 pb-28 pt-3 sm:px-5 lg:gap-6 lg:px-6 lg:pb-12 lg:pt-4">
        <GlassySidebar
          activeSection={section}
          onSelectSection={(sec) => {
            setSection(sec);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          activeMood={filters.mood}
          onSelectMood={(m) => {
            updateFilters({ mood: m });
            if (section === 'favorit' || section === 'tonton-nanti') setSection('beranda');
          }}
          moodCounts={moodCounts}
          favoritesCount={favorites.length}
          watchlistCount={watchlist.length}
          watchedCount={watched.length}
          searchQuery={filters.query}
          onSearchChange={(q) => updateFilters({ query: q })}
          onOpenSearchFocus={openSearchFocus}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onOpenRandomizer={() => setRandomizerOpen(true)}
          onToggleFilterBar={() => {
            setShowAdvanced((v) => {
              const next = !v;
              if (next) {
                window.setTimeout(() => {
                  document.getElementById('filter-strip')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 60);
              }
              return next;
            });
          }}
          profileName={profileName}
          onRenameProfile={(name) => {
            setProfileName(name);
            showToast(`Nama diperbarui jadi ${name}`);
          }}
          mobileOpen={mobileDrawerOpen}
          onCloseMobile={() => setMobileDrawerOpen(false)}
          searchInputRef={searchInputRef}
        />

        <main className="flex min-w-0 flex-1 flex-col gap-5 sm:gap-6">
          {/* Spotlight Hero (on Beranda when not typing a search query) */}
          {section === 'beranda' && spotlightItem && !filters.query.trim() && (
            <SpotlightHero
              item={spotlightItem}
              isFavorite={favorites.includes(spotlightItem.id)}
              isWatchlisted={watchlist.includes(spotlightItem.id)}
              onOpenDetail={(i) => setSelectedItemId(i.id)}
              onToggleFavorite={handleToggleFavorite}
              onToggleWatchlist={handleToggleWatchlist}
              onOpenRandomizer={() => setRandomizerOpen(true)}
              moodLabel={activeMoodObj?.shortLabel}
            />
          )}

          {/* Section header on Jelajah / Favorit / Tonton Nanti or when searching */}
          {(section !== 'beranda' || filters.query.trim().length > 0) && (
            <header className="pt-1 sm:pt-2">
              <div className="flex items-center gap-2.5">
                {section === 'favorit' && <Heart className="h-6 w-6 text-[#eb6b97]" />}
                {section === 'tonton-nanti' && <Bookmark className="h-6 w-6 text-[#f2b84b]" />}
                {section === 'beranda' && filters.query.trim() && (
                  <Search className="h-5 w-5 text-[#78a8ff]" />
                )}
                <h1 className="font-display text-[36px] leading-[1.02] text-white sm:text-[46px]">
                  {filters.query.trim() && section === 'beranda'
                    ? `Hasil untuk "${filters.query.trim()}"`
                    : sectionTitle}
                </h1>
              </div>
              <p className="mt-1.5 max-w-[65ch] text-[14px] text-[#abc1dc]">{sectionSubtitle}</p>
            </header>
          )}

          {/* Mood + Time + Genre + Year + Sort Strip */}
          <FilterStrip
            filters={filters}
            genres={genres}
            totalResults={displayItems.length}
            showAdvanced={showAdvanced}
            onToggleAdvanced={() => setShowAdvanced((v) => !v)}
            onUpdate={updateFilters}
            onReset={resetFilters}
            onOpenRandomizer={() => setRandomizerOpen(true)}
            isLiveSearching={isLiveSearching}
          />

          {/* Honest retryable banner when live API search fails */}
          {liveSearchError && (
            <div
              data-testid="api-error-banner"
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f2b84b]/35 bg-[#f2b84b]/10 px-4 py-3 text-[13px] text-[#fae6b8]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-[#f2b84b]" />
                <span>{liveSearchError}</span>
              </span>
              <button
                type="button"
                onClick={() => setSearchRetryTick((n) => n + 1)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#f2b84b]/45 bg-[#f2b84b]/20 px-3.5 text-[12px] font-semibold text-[#ffe6a8] transition-colors hover:bg-[#f2b84b]/30 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Coba lagi
              </button>
            </div>
          )}

          {/* Mirip Favoritmu (Cosine Similarity over Genre + Mood vectors) */}
          {section === 'beranda' && !filters.query.trim() && (
            <SimilarFavorites
              profile={tasteProfile}
              compactEmpty
              onOpenDetail={(i) => setSelectedItemId(i.id)}
              onToggleFavorite={handleToggleFavorite}
              onToggleWatchlist={handleToggleWatchlist}
              onBrowseAction={() => {
                document.getElementById('katalog-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />
          )}

          {/* Section label above poster grid on Beranda */}
          {section === 'beranda' && !filters.query.trim() && (
            <div id="katalog-grid" className="flex items-end justify-between gap-3 pt-1 scroll-mt-4">
              <div>
                <h2 className="font-display text-[28px] leading-tight text-white sm:text-[32px]">
                  {sectionTitle}
                </h2>
                <p className="mt-0.5 text-[13px] text-[#a6bdd7]">{sectionSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSection('jelajah')}
                className="hidden shrink-0 rounded-full border border-white/14 bg-white/[0.05] px-4 py-2 text-[12.5px] font-medium text-[#dce8f8] hover:bg-white/[0.12] sm:inline-flex"
              >
                Lihat semua
              </button>
            </div>
          )}

          {/* Poster Grid (Editorial asymmetric first card on Beranda desktop) */}
          {gridItems.length > 0 ? (
            <section
              aria-label="Daftar rekomendasi anime dan film"
              className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4"
            >
              {gridItems.map((item, idx) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  featured={section === 'beranda' && !filters.query.trim() && idx === 0 && gridItems.length >= 5}
                  isFavorite={favorites.includes(item.id)}
                  isWatchlisted={watchlist.includes(item.id)}
                  onOpenDetail={(i) => setSelectedItemId(i.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              ))}
            </section>
          ) : (
            <div className="glass-surface flex flex-col items-center justify-center rounded-[26px] px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-[#f2b84b]">
                {section === 'favorit' ? (
                  <Heart className="h-5 w-5" />
                ) : section === 'tonton-nanti' ? (
                  <Bookmark className="h-5 w-5" />
                ) : (
                  <Sparkles className="h-5 w-5" />
                )}
              </div>
              <h3 className="font-display mt-4 text-[28px] text-white">
                {hasFilterBlockingSaved
                  ? 'Tidak ada judul tersimpan yang cocok filter ini'
                  : section === 'favorit'
                    ? 'Belum ada judul favorit'
                    : section === 'tonton-nanti'
                      ? 'Antrean masih kosong'
                      : 'Tidak ada yang pas dengan filter ini'}
              </h3>
              <p className="mt-1.5 max-w-[46ch] text-[13.5px] leading-relaxed text-[#abc1dc]">
                {hasFilterBlockingSaved
                  ? 'Judul tersimpanmu masih aman, hanya tersembunyi oleh filter mood, durasi, genre, atau pencarian yang aktif.'
                  : section === 'favorit'
                    ? 'Ketuk ikon hati pada poster yang kamu suka untuk menyimpannya di sini.'
                    : section === 'tonton-nanti'
                      ? 'Simpan anime atau film lewat ikon penanda supaya mudah dicari saat waktu luang tiba.'
                      : 'Longgarkan filter durasi, genre, atau tahun supaya katalog bisa menampilkan lebih banyak pilihan.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                {hasFilterBlockingSaved || (section !== 'favorit' && section !== 'tonton-nanti') ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f7f9fc] px-5 text-[13px] font-semibold text-[#0f172a]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset filter
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSection('beranda')}
                    className="inline-flex h-10 items-center rounded-full bg-[#f7f9fc] px-5 text-[13px] font-semibold text-[#0f172a]"
                  >
                    Jelajahi rekomendasi
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Also surface Mirip Favoritmu directly on the Favorit tab */}
          {section === 'favorit' && (
            <div className="pt-2">
              <SimilarFavorites
                profile={tasteProfile}
                onOpenDetail={(i) => setSelectedItemId(i.id)}
                onToggleFavorite={handleToggleFavorite}
                onToggleWatchlist={handleToggleWatchlist}
                onBrowseAction={() => setSection('beranda')}
              />
            </div>
          )}

          {/* Subtle footer disclosing real data sources */}
          <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-5 text-[12px] text-[#8da5c4]">
            <p>
              SoraKino · Data anime dari AniList GraphQL (cadangan Jikan), film dari{' '}
              {hasTmdbKey() ? 'TMDB API v3' : 'katalog IMDb terkurasi & Wikipedia'}.
            </p>
            <p>Favorit dan antrean tersimpan otomatis di browser perangkatmu.</p>
          </footer>
        </main>
      </div>

      {/* Mobile bottom floating frosted dock */}
      <MobileBottomNav
        activeSection={section}
        favoritesCount={favorites.length}
        watchlistCount={watchlist.length}
        onSelectSection={(sec) => {
          setSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenRandomizer={() => setRandomizerOpen(true)}
      />

      {/* Detail Modal / Mobile Sheet */}
      <DetailModal
        item={selectedItem}
        similar={similarItems}
        isFavorite={selectedItem ? favorites.includes(selectedItem.id) : false}
        isWatchlisted={selectedItem ? watchlist.includes(selectedItem.id) : false}
        isWatched={selectedItem ? watched.includes(selectedItem.id) : false}
        onClose={() => setSelectedItemId(null)}
        onToggleFavorite={handleToggleFavorite}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleWatched={handleToggleWatched}
        onPickSimilar={(sim) => setSelectedItemId(sim.id)}
      />

      {/* Randomizer Modal */}
      <RandomizerModal
        open={randomizerOpen}
        pool={rankedAll.length > 0 ? rankedAll : displayItems}
        watchlist={watchlist}
        onClose={() => setRandomizerOpen(false)}
        onOpenDetail={(picked) => setSelectedItemId(picked.id)}
        onToggleWatchlist={handleToggleWatchlist}
      />

      {/* Transient feedback toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            role="status"
            aria-live="polite"
            className="glass-frosted-bar pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full px-4 py-2 text-[12.5px] font-medium text-white lg:bottom-6"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
