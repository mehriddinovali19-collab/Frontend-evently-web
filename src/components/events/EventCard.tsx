import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ArrowUpRight, Bookmark } from 'lucide-react';
import { toast } from 'sonner';
import { EventItem } from '../../types';
import { EventCover } from './EventCover';
import { Badge } from '../ui/badge';
import { formatShortDate } from '../../lib/date';
import { useFavorites } from '../../hooks/useFavorites';
import { cn } from '../../lib/utils';

interface EventCardProps {
  event: EventItem;
}

export const EventCard: React.FC<EventCardProps> = React.memo(({ event }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorited = isFavorite(event.id);

  const isExpired = new Date(event.start_at) <= new Date();
  const isFull = event.status === 'full' || event.available_seats === '0';
  const isClosed = event.status === 'closed' || event.status === 'cancelled' || isExpired;

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite(event.id);
    if (!favorited) {
      toast.success(`"${event.title}" saqlanganlarga qo'shildi`);
    } else {
      toast.info(`"${event.title}" saqlanganlardan olib tashlandi`);
    }
  };

  return (
    <div className="group relative flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-white/10 bg-card p-4 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/40">
      <div className="space-y-3">
        {/* Cover with Bookmark button */}
        <div className="relative overflow-hidden rounded-2xl">
          <Link to={`/events/${event.id}`}>
            <EventCover
              type={event.event_type}
              showBadge={true}
              className="h-40 w-full group-hover:scale-[1.02] transition-transform duration-300 cursor-pointer"
            />
          </Link>

          {/* Bookmark Button */}
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={favorited ? "Saqlanganlardan o'chirish" : "Saqlash"}
            className={cn(
              "absolute top-3 right-3 z-20 h-8 w-8 rounded-full backdrop-blur-md transition-all duration-200 flex items-center justify-center",
              favorited
                ? "bg-primary text-white shadow-md scale-105"
                : "bg-black/40 text-white/90 hover:bg-black/60 hover:text-white"
            )}
          >
            <Bookmark className={cn("h-4 w-4", favorited && "fill-current")} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
            <span className="flex items-center gap-1 font-semibold">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              {formatShortDate(event.start_at)}
            </span>
            {isClosed ? (
              <Badge variant="destructive" className="text-[10px] py-0 px-2 font-semibold">
                {isExpired ? "Tugagan (Yopilgan)" : "Yopilgan"}
              </Badge>
            ) : isFull ? (
              <Badge variant="warning" className="text-[10px] py-0 px-2 font-semibold">
                Joy to'lgan
              </Badge>
            ) : (
              <Badge variant="success" className="text-[10px] py-0 px-2 font-semibold">
                Ochiq
              </Badge>
            )}
          </div>

          <Link to={`/events/${event.id}`}>
            <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-primary transition-colors line-clamp-2 leading-snug">
              {event.title}
            </h3>
          </Link>

          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed font-medium">
            {event.description}
          </p>
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-4 mt-3 border-t border-border/60 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium truncate max-w-[150px]" title={event.location}>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">{event.location}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
            <Users className="h-3.5 w-3.5" />
            {event.available_seats} joy
          </span>
          <Link
            to={`/events/${event.id}`}
            className="h-7 w-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-colors"
            title="Batafsil"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
});
