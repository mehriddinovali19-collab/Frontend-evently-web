import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Ticket,
  Calendar,
  MapPin,
  QrCode,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  XCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { registrationsApi } from '../api/registrations';
import { MyRegistration } from '../types';
import { formatDate } from '../lib/date';
import { EventCover } from '../components/events/EventCover';
import { QrTicketModal } from '../components/tickets/QrTicketModal';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { usePageTitle } from '../hooks/usePageTitle';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { cn } from '../lib/utils';

export const MyTicketsPage: React.FC = () => {
  usePageTitle('Mening chiptalarim', "Siz ro'yxatdan o'tgan barcha faol va bekor qilingan tadbirlar chiptalari");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'myeventlyBot';
  const [activeTab, setActiveTab] = useState<'all' | 'confirmed' | 'cancelled'>('confirmed');
  const [selectedTicket, setSelectedTicket] = useState<MyRegistration | null>(null);
  const [ticketToCancel, setTicketToCancel] = useState<MyRegistration | null>(null);

  // Fetch registrations from backend
  const {
    data: registrationsData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['my-registrations', 'all'],
    queryFn: () => registrationsApi.getMyRegistrations(),
  });

  const registrations: MyRegistration[] = registrationsData?.results || [];

  // Filter registrations by active tab
  const filteredRegistrations = registrations.filter((reg) => {
    if (activeTab === 'all') return true;
    return reg.status === activeTab;
  });

  // Count metrics
  const activeCount = registrations.filter((r) => r.status === 'confirmed').length;
  const cancelledCount = registrations.filter((r) => r.status === 'cancelled').length;

  // Unregister / Cancel registration mutation
  const cancelMutation = useMutation({
    mutationFn: (eventId: number) => registrationsApi.unregisterFromEvent(eventId),
    onSuccess: () => {
      toast.info("Arizangiz muvaffaqiyatli bekor qilindi");
      setTicketToCancel(null);
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['event-detail'] });
      queryClient.invalidateQueries({ queryKey: ['events-catalog'] });
    },
    onError: (error: any) => {
      const errorMsg =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Arizani bekor qilishda xatolik yuz berdi.";
      toast.error(errorMsg);
    },
  });

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-6xl space-y-8 animate-fade-in">
      {/* 1. Header Banner & Stats */}
      <div className="p-6 sm:p-8 rounded-3xl border border-primary/20 bg-gradient-to-r from-primary-600/15 via-indigo-600/10 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xs backdrop-blur-md">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
            <Ticket className="h-3.5 w-3.5" />
            <span>Shaxsiy Chiptalar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Mening Arizalarim va Chiptalarim
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-xl">
            Siz ro'yxatdan o'tgan tadbirlar, faol QR kodli elektron chiptalaringiz va bekor qilingan arizalaringiz tarixi.
          </p>
        </div>

        {/* Quick Stats Pills */}
        <div className="flex items-center gap-3">
          <div className="p-3 px-4 rounded-2xl bg-card/90 border border-border/80 shadow-xs text-center min-w-[90px]">
            <p className="text-xl font-black text-primary">{activeCount}</p>
            <p className="text-[11px] text-muted-foreground font-medium">Faol chiptalar</p>
          </div>
          <div className="p-3 px-4 rounded-2xl bg-card/90 border border-border/80 shadow-xs text-center min-w-[90px]">
            <p className="text-xl font-black text-foreground">{registrations.length}</p>
            <p className="text-[11px] text-muted-foreground font-medium">Jami arizalar</p>
          </div>
        </div>
      </div>

      {/* Telegram Notification Status Banner */}
      {user?.telegram_chat_id ? (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-foreground shadow-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>
              Telegram botingiz ulangan (Chat ID: <strong>{user.telegram_chat_id}</strong>). Tadbirlardan 1 kun va 1 soat oldin sizga eslatmalar yuboriladi.
            </span>
          </div>
          <Button variant="outline" size="sm" asChild className="rounded-xl text-xs h-8 shrink-0">
            <a href={`https://t.me/${botUsername}`} target="_blank" rel="noopener noreferrer">
              Botni ochish
            </a>
          </Button>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-foreground shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-blue-500 shrink-0" />
            <span>
              Tadbirlardan 1 kun va 1 soat oldin avtomatik eslatmalar va QR chiptalarni Telegram orqali qabul qilish uchun botni ulang.
            </span>
          </div>
          <Button variant="default" size="sm" asChild className="rounded-xl text-xs h-8 shrink-0 bg-blue-600 hover:bg-blue-700">
            <Link to="/profile">
              Telegramni ulash
            </Link>
          </Button>
        </div>
      )}

      {/* 2. Tabs Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-muted/40 border border-border/60">
          <button
            type="button"
            onClick={() => setActiveTab('confirmed')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200",
              activeTab === 'confirmed'
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Faol arizalar ({activeCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cancelled')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200",
              activeTab === 'cancelled'
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Bekor qilinganlar ({cancelledCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all duration-200",
              activeTab === 'all'
                ? "bg-primary text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span>Barchasi ({registrations.length})</span>
          </button>
        </div>

        <Button asChild variant="outline" size="sm" className="rounded-xl text-xs gap-1.5">
          <Link to="/events">
            Yangi tadbirlarni kashf etish
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      {/* 3. Tickets Content Area */}
      <div className="space-y-4">
        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="p-6 rounded-3xl border border-border/80 bg-card space-y-4 shadow-xs"
              >
                <div className="flex gap-4">
                  <Skeleton className="h-20 w-24 rounded-2xl shrink-0" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
                <div className="pt-2 border-t border-border/60 flex justify-between">
                  <Skeleton className="h-9 w-32 rounded-xl" />
                  <Skeleton className="h-9 w-24 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="p-12 text-center rounded-3xl border border-destructive/30 bg-destructive/5 space-y-4 max-w-md mx-auto">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <h3 className="text-lg font-bold text-foreground">
              Arizalarni yuklashda xatolik yuz berdi
            </h3>
            <p className="text-xs text-muted-foreground">
              Server bilan bog'lanishda muammo bo'ldi. Iltimos qayta urinib ko'ring.
            </p>
            <Button variant="outline" onClick={() => refetch()} className="gap-2">
              <RotateCcw className="h-4 w-4" /> Qayta urinish
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && filteredRegistrations.length === 0 && (
          <div className="p-16 text-center rounded-3xl border border-border/60 bg-card space-y-4 max-w-md mx-auto animate-fade-in">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <Ticket className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-foreground">
              {activeTab === 'cancelled'
                ? "Bekor qilingan arizalar mavjud emas"
                : "Hozircha hech qanday faol chiptangiz yo'q"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {activeTab === 'cancelled'
                ? "Siz barcha ro'yxatdan o'tgan tadbirlaringizda faol ishtirok etyapsiz."
                : "Tadbirlar katalogiga o'tib, qiziqarli master-klass yoki seminarga bepul yoziling."}
            </p>
            <Button asChild className="rounded-xl">
              <Link to="/events">Tadbirlar katalogiga o'tish</Link>
            </Button>
          </div>
        )}

        {/* Tickets Grid */}
        {!isLoading && !isError && filteredRegistrations.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredRegistrations.map((reg) => {
              const event = reg.event;
              const isConfirmed = reg.status === 'confirmed';

              return (
                <div
                  key={reg.id}
                  className="group relative flex flex-col justify-between rounded-3xl border border-border/80 bg-card p-5 sm:p-6 shadow-soft hover:shadow-xl transition-all duration-300 hover:border-primary/40 space-y-5"
                >
                  <div className="flex gap-4 sm:gap-5">
                    {/* Event Mini Cover */}
                    <Link to={`/events/${event.id}`} className="shrink-0">
                      <EventCover
                        type={event.event_type}
                        className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl cursor-pointer group-hover:scale-105 transition-transform"
                      />
                    </Link>

                    {/* Meta info */}
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                          {event.event_type}
                        </span>
                        <Badge
                          variant={isConfirmed ? 'success' : 'destructive'}
                          className="text-[10px] py-0.5 px-2"
                        >
                          {isConfirmed ? 'Tasdiqlangan' : 'Bekor qilingan'}
                        </Badge>
                      </div>

                      <Link to={`/events/${event.id}`}>
                        <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {event.title}
                        </h3>
                      </Link>

                      <div className="space-y-1 pt-1 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5 truncate">
                          <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="truncate">{formatDate(event.start_at)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="truncate">{event.location}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Row */}
                  <div className="pt-4 border-t border-border/60 flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted-foreground text-[11px]">
                      Ro'yxatdan o'tildi:{' '}
                      <strong className="text-foreground font-semibold">
                        {reg.created_at ? formatDate(reg.created_at) : 'Yaqinda'}
                      </strong>
                    </span>

                    <div className="flex items-center gap-2">
                      {isConfirmed && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setTicketToCancel(reg)}
                          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive rounded-lg"
                        >
                          Bekor qilish
                        </Button>
                      )}

                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => setSelectedTicket(reg)}
                        className="gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold shadow-xs"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        <span>QR Chipta</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. QR Ticket Modal */}
      <QrTicketModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        registration={selectedTicket}
      />

      {/* 5. Cancel Confirmation Modal */}
      <Dialog
        open={!!ticketToCancel}
        onOpenChange={(open) => !open && setTicketToCancel(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              Arizani bekor qilish
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-2">
              Haqiqatan ham "<strong>{ticketToCancel?.event.title}</strong>" tadbiriga
              yozilgan arizangizni bekor qilmoqchimisiz? Bo'shatilgan o'rin boshqa qatnashuvchiga taqdim etiladi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTicketToCancel(null)}
              disabled={cancelMutation.isPending}
              className="rounded-xl"
            >
              Ortga
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => ticketToCancel && cancelMutation.mutate(ticketToCancel.event.id)}
              disabled={cancelMutation.isPending}
              className="rounded-xl gap-2"
            >
              {cancelMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Ha, bekor qilinsin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
