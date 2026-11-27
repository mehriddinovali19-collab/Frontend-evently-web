import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Sparkles, Trash2, ArrowRight } from 'lucide-react';
import { eventsApi } from '../api/events';
import { EventItem } from '../types';
import { EventCard } from '../components/events/EventCard';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { useFavorites } from '../hooks/useFavorites';
import { usePageTitle } from '../hooks/usePageTitle';

export const FavoritesPage: React.FC = () => {
  usePageTitle('Saqlangan tadbirlar', "O'zingizga yoqqan va saqlab qo'ygan tadbirlaringiz ro'yxati");
  const { favorites, clearFavorites } = useFavorites();

  // Fetch favorited events directly by their IDs
  const { data: favoritedEvents = [], isLoading } = useQuery({
    queryKey: ['favorited-events-list', favorites],
    queryFn: async () => {
      if (favorites.length === 0) return [];
      const promises = favorites.map(async (id) => {
        try {
          return await eventsApi.getEventById(id);
        } catch {
          return null;
        }
      });
      const results = await Promise.all(promises);
      return results.filter((item): item is EventItem => item !== null);
    },
    enabled: favorites.length > 0,
  });

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-7xl space-y-8 animate-fade-in">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-3xl border border-primary/20 bg-gradient-to-r from-primary-600/10 via-indigo-600/5 to-transparent flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 backdrop-blur-md shadow-xs">
        <div className="space-y-2">
          <Badge variant="default" className="gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Saqlanganlar
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            Saqlangan tadbirlar
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm max-w-xl">
            Siz keyinroq qatnashmoqchi bo'lgan yoki qiziq tuyulgan barcha tadbirlar shu yerda saqlanadi.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {favorites.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearFavorites}
              className="gap-1.5 rounded-xl text-xs hover:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Barchasini tozalash
            </Button>
          )}
          <Button asChild size="sm" className="rounded-xl text-xs gap-1.5">
            <Link to="/events">
              Tadbirlarni ko'rish
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Content */}
      {favorites.length === 0 ? (
        <div className="p-16 text-center rounded-3xl border border-border/60 bg-card space-y-4 max-w-md mx-auto shadow-xs">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Bookmark className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-foreground">Hozircha saqlangan tadbirlar yo'q</h3>
          <p className="text-sm text-muted-foreground">
            Tadbirlar katalogiga o'ting va o'zingizga ma'qul kelganlarini xatcho'p (bookmark) belgisi orqali saqlab oling.
          </p>
          <Button asChild className="rounded-xl">
            <Link to="/events">Tadbirlar katalogiga o'tish</Link>
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: Math.min(favorites.length, 4) }).map((_, index) => (
            <div
              key={index}
              className="rounded-2xl border border-border/80 bg-card p-4 space-y-4 shadow-xs"
            >
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : favoritedEvents.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {favoritedEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="p-16 text-center rounded-3xl border border-border/60 bg-card space-y-4 max-w-md mx-auto shadow-xs">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Bookmark className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold text-foreground">Saqlangan tadbirlar topilmadi</h3>
          <p className="text-sm text-muted-foreground">
            Saqlangan tadbirlar o'chirilgan yoki ko'chirilgan bo'lishi mumkin.
          </p>
          <Button variant="outline" onClick={clearFavorites} className="rounded-xl">
            Ro'yxatni tozalash
          </Button>
        </div>
      )}
    </div>
  );
};
