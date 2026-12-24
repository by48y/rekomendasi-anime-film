import { Bookmark, Compass, Dice5, Film, Heart, Home, Menu, Search } from 'lucide-react';
import type { NavSection } from '../types/media';

interface MobileHeaderProps {
  onOpenDrawer: () => void;
  onFocusSearch: () => void;
}

export function MobileHeader({ onOpenDrawer, onFocusSearch }: MobileHeaderProps) {
  return (
    <header className="glass-frosted-bar sticky top-2.5 z-30 mx-3 flex h-14 items-center justify-between rounded-full px-2.5 lg:hidden">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDrawer}
          aria-label="Buka menu sidebar"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-white active:scale-95"
        >
          <Menu className="h-[18px] w-[18px]" />
        </button>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#235ce5] text-white">
            <Film className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white">SoraKino</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onFocusSearch}
        aria-label="Cari judul"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-white active:scale-95"
      >
        <Search className="h-[18px] w-[18px]" />
      </button>
    </header>
  );
}

interface MobileBottomNavProps {
  activeSection: NavSection;
  favoritesCount: number;
  watchlistCount: number;
  onSelectSection: (section: NavSection) => void;
  onOpenRandomizer: () => void;
}

export function MobileBottomNav({
  activeSection,
  favoritesCount,
  watchlistCount,
  onSelectSection,
  onOpenRandomizer,
}: MobileBottomNavProps) {
  const items: { id: NavSection | 'acak'; label: string; icon: typeof Home; count?: number }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'jelajah', label: 'Jelajah', icon: Compass },
    { id: 'acak', label: 'Acak', icon: Dice5 },
    { id: 'favorit', label: 'Favorit', icon: Heart, count: favoritesCount },
    { id: 'tonton-nanti', label: 'Antrean', icon: Bookmark, count: watchlistCount },
  ];

  return (
    <nav
      aria-label="Navigasi bawah"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:hidden pointer-events-none"
    >
      <div className="glass-frosted-bar pointer-events-auto flex w-full max-w-md items-center justify-between rounded-full px-1.5 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isAcak = item.id === 'acak';
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (isAcak ? onOpenRandomizer() : onSelectSection(item.id as NavSection))}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-12 min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium transition-colors active:scale-95 ${
                isAcak
                  ? 'bg-[#235ce5] text-white shadow-[0_6px_18px_rgba(35,92,229,0.45)]'
                  : isActive
                    ? 'bg-[#f7f9fc] text-[#0f172a]'
                    : 'text-[#c2d4eb]'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.9} />
              <span>{item.label}</span>
              {!isActive && !isAcak && (item.count || 0) > 0 && (
                <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-[#f2b84b]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
