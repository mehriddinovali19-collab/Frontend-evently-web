import { useState, useEffect, useCallback } from 'react';

const FAVORITES_KEY = 'evently_favorites';

// Shared module-level in-memory cache to prevent repeated localStorage parsing
let cachedFavorites: number[] | null = null;
const listeners = new Set<(favs: number[]) => void>();

function getStoredFavorites(): number[] {
  if (cachedFavorites !== null) return cachedFavorites;
  try {
    const stored = localStorage.getItem(FAVORITES_KEY);
    cachedFavorites = stored ? JSON.parse(stored) : [];
  } catch {
    cachedFavorites = [];
  }
  return cachedFavorites || [];
}

function notifyListeners(newFavorites: number[]) {
  cachedFavorites = newFavorites;
  listeners.forEach((listener) => listener(newFavorites));
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<number[]>(getStoredFavorites);

  useEffect(() => {
    listeners.add(setFavorites);
    return () => {
      listeners.delete(setFavorites);
    };
  }, []);

  const isFavorite = useCallback(
    (id: number) => favorites.includes(id),
    [favorites]
  );

  const toggleFavorite = useCallback((id: number) => {
    try {
      const current = getStoredFavorites();
      const updated = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];

      localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
      notifyListeners(updated);
    } catch (e) {
      console.error('Failed to update favorites:', e);
    }
  }, []);

  const clearFavorites = useCallback(() => {
    localStorage.removeItem(FAVORITES_KEY);
    notifyListeners([]);
  }, []);

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  };
}
