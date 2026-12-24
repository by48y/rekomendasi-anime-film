import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEYS = {
  favorites: 'sorakino.favorites.v1',
  watchlist: 'sorakino.watchlist.v1',
  watched: 'sorakino.watched.v1',
  profile: 'sorakino.profile.v1',
  sidebar: 'sorakino.sidebarCollapsed.v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or restricted mode
  }
}

export function useLocalLibrary() {
  const [favorites, setFavorites] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.favorites, [])
  );
  const [watchlist, setWatchlist] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.watchlist, [])
  );
  const [watched, setWatched] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_KEYS.watched, [])
  );
  const [profileName, setProfileName] = useState<string>(() =>
    readJson<string>(STORAGE_KEYS.profile, 'Penonton Malam')
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    readJson<boolean>(STORAGE_KEYS.sidebar, false)
  );

  useEffect(() => writeJson(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => writeJson(STORAGE_KEYS.watchlist, watchlist), [watchlist]);
  useEffect(() => writeJson(STORAGE_KEYS.watched, watched), [watched]);
  useEffect(() => writeJson(STORAGE_KEYS.profile, profileName), [profileName]);
  useEffect(() => writeJson(STORAGE_KEYS.sidebar, sidebarCollapsed), [sidebarCollapsed]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const toggleWatchlist = useCallback((id: string) => {
    setWatchlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const toggleWatched = useCallback((id: string) => {
    setWatched((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  return {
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
  };
}
