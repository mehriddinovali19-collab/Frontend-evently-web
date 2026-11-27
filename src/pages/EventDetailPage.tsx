import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Mail,
  Share2,
  Bookmark,
  ChevronLeft,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Send,
  Loader2,
  Navigation,
} from 'lucide-react';
import { toast } from 'sonner';
import { eventsApi } from '../api/events';
import { registrationsApi } from '../api/registrations';
import { useAuth } from '../hooks/useAuth';
import { useFavorites } from '../hooks/useFavorites';
import { EventCover } from '../components/events/EventCover';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { formatDate } from '../lib/date';
import { cn } from '../lib/utils';
import { usePageTitle } from '../hooks/usePageTitle';

export const EventDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const telegramBotUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'myeventlyBot';

  // 1. Fetch Event Detail
  const {
    data: event,
    isLoading: isLoadingEvent,
    isError: isErrorEvent,
    refetch: refetchEvent,
  } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => eventsApi.getEventById(eventId),
    enabled: !isNaN(eventId) && eventId > 0,
  });

  usePageTitle(event ? event.title : 'Tadbir tafsilotlari', event?.description?.substring(0, 150));

  // 2. Fetch User Registrations to check if current user is registered
  const {
    data: myRegistrationsData,
  } = useQuery({
    queryKey: ['my-registrations', 'active'],
    queryFn: () => registrationsApi.getMyRegistrations({ status: 'confirmed' }),
    enabled: isAuthenticated,
  });

  const isUserRegistered = myRegistrationsData?.results?.some(
    (reg) => reg.event.id === eventId && reg.status === 'confirmed'
  );

  // 3. Register Mutation
  const registerMutation = useMutation({
    mutationFn: () => registrationsApi.registerForEvent(eventId),
    onSuccess: () => {
      toast.success("Tadbirga muvaffaqiyatli ro'yxatdan o'tdingiz!");
      queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
      queryClient.invalidateQueries({ queryKey: ['events-catalog'] });
    },
    onError: (error: any) => {
      const errorMsg =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Ro'yxatdan o'tishda xatolik yuz berdi. Qayta urinib ko'ring.";
      toast.error(errorMsg);
    },
  });

  // 4. Unregister Mutation
  const unregisterMutation = useMutation({
    mutationFn: () => registrationsApi.unregisterFromEvent(eventId),
    onSuccess: () => {
      toast.info("Arizangiz muvaffaqiyatli bekor qilindi");
      setIsCancelModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
      queryClient.invalidateQueries({ queryKey: ['my-registrations'] });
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

  const handleRegisterClick = () => {
    if (!isAuthenticated) {
      toast.info("Tadbirga ro'yxatdan o'tish uchun avval tizimga kiring");
      navigate(`/login?redirect=/events/${eventId}`);
      return;
    }
    registerMutation.mutate();
  };

  const handleFavoriteToggle = () => {
    if (!event) return;
    toggleFavorite(event.id);
    if (!isFavorite(event.id)) {
      toast.success(`"${event.title}" saqlanganlarga qo'shildi`);
    } else {
      toast.info(`"${event.title}" saqlanganlardan olib tashlandi`);
    }
  };

  const handleShare = () => {
    const currentUrl = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: event?.title || 'Evently Tadbiri',
        text: `Evently orqali ushbu tadbirga qatnashing: ${event?.title}`,
        url: currentUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(currentUrl);
      toast.success("Havola nusxalandi!");
    }
  };

  // Loading Skeleton
  if (isLoadingEvent) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl space-y-8 animate-fade-in">
        <Skeleton className="h-8 w-40 rounded-xl" />
        <Skeleton className="h-64 sm:h-80 w-full rounded-3xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-10 w-3/4 rounded-xl" />
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-72 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (isErrorEvent || !event) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md text-center space-y-4">
        <AlertCircle className="h-14 w-14 text-destructive mx-auto" />
        <h2 className="text-2xl font-bold text-foreground">Tadbir topilmadi</h2>
        <p className="text-sm text-muted-foreground">
          Bunday tadbir mavjud emas yoki tizimdan o'chirilgan bo'lishi mumkin.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button variant="outline" onClick={() => refetchEvent()}>
            <RotateCcw className="h-4 w-4 mr-2" /> Qayta urinish
          </Button>
          <Button asChild>
            <Link to="/events">Katalogga qaytish</Link>
          </Button>
        </div>
      </div>
    );
  }

  const isExpired = new Date(event.start_at) <= new Date();
  const isFull = event.status === 'full' || event.available_seats === '0';
  const isClosed = event.status === 'closed' || event.status === 'cancelled' || isExpired;
  const isCompleted = event.status === 'completed' || isExpired;
  const favorited = isFavorite(event.id);

  // Capacity calculation
  const totalCapacity = event.capacity || (event.registered_count + parseInt(event.available_seats, 10)) || 100;
  const occupancyPercentage = Math.min(
    100,
    Math.round((event.registered_count / totalCapacity) * 100)
  );

  // External Maps URLs
  const encodedLocation = encodeURIComponent(event.location);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedLocation}`;
  const yandexMapsUrl = `https://yandex.com/maps/?text=${encodedLocation}`;

  // Telegram Direct Links
  const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(
    window.location.href
  )}&text=${encodeURIComponent(`🚀 Evently tadbiri: ${event.title}\n\nJoylashuv: ${event.location}\nBoshlanish vaqti: ${formatDate(event.start_at)}`)}`;

  const telegramBotDeepLink = `https://t.me/${telegramBotUsername}?start=event_${event.id}`;

  return (
    <div className="container mx-auto px-4 py-6 sm:py-10 max-w-6xl space-y-8 animate-fade-in">
      {/* 1. Back Navigation & Action Bar */}
      <div className="flex items-center justify-between gap-4">
        <Button
          variant="ghost"
          size="sm"
          asChild
          className="gap-1.5 text-muted-foreground hover:text-foreground -ml-2 rounded-xl"
        >
          <Link to="/events">
            <ChevronLeft className="h-4 w-4" />
            <span>Katalogga qaytish</span>
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          {/* Favorite Toggle Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleFavoriteToggle}
            className={cn(
              "gap-1.5 rounded-xl transition-colors",
              favorited && "text-primary border-primary/40 bg-primary/5"
            )}
          >
            <Bookmark className={cn("h-4 w-4", favorited && "fill-primary text-primary")} />
            <span className="hidden sm:inline">
              {favorited ? 'Saqlangan' : 'Saqlash'}
            </span>
          </Button>

          {/* Share Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="gap-1.5 rounded-xl"
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Ulashish</span>
          </Button>
        </div>
      </div>

      {/* 2. Banner Cover Card */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl border border-border/70">
        <EventCover
          type={event.event_type}
          title={event.title}
          className="h-64 sm:h-80 md:h-96 w-full p-6 sm:p-10 justify-between"
          showBadge={true}
        />

        {/* Status indicator badge overlay */}
        <div className="absolute top-6 right-6 z-20 flex items-center gap-2">
          {isClosed ? (
            <Badge variant="destructive" className="py-1 px-3 text-xs shadow-md">
              Yopilgan
            </Badge>
          ) : isCompleted ? (
            <Badge variant="secondary" className="py-1 px-3 text-xs shadow-md">
              Yakunlangan
            </Badge>
          ) : isFull ? (
            <Badge variant="warning" className="py-1 px-3 text-xs shadow-md">
              Joylar to'lgan
            </Badge>
          ) : (
            <Badge variant="success" className="py-1 px-3 text-xs shadow-md">
              Ro'yxatga olish ochiq
            </Badge>
          )}
        </div>
      </div>

      {/* 3. Main Grid: Left Content & Right Sticky Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (8 cols): Details & Description */}
        <div className="lg:col-span-8 space-y-8">
          {/* Title & Key Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-primary">
              <span className="capitalize px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20">
                {event.event_type}
              </span>
              <span className="text-muted-foreground">• Bepul ishtirok</span>
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
              {event.title}
            </h1>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Start Time */}
            <div className="p-4 rounded-2xl bg-card border border-border/80 flex items-start gap-3.5 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Calendar className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-muted-foreground font-medium">Boshlanish vaqti</p>
                <p className="text-sm font-bold text-foreground">
                  {formatDate(event.start_at)}
                </p>
              </div>
            </div>

            {/* End Time */}
            <div className="p-4 rounded-2xl bg-card border border-border/80 flex items-start gap-3.5 shadow-xs">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-muted-foreground font-medium">Tugash vaqti</p>
                <p className="text-sm font-bold text-foreground">
                  {formatDate(event.end_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div className="space-y-3 p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs">
            <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Tadbir haqida
            </h2>
            <div className="text-sm sm:text-base text-muted-foreground leading-relaxed whitespace-pre-line">
              {event.description}
            </div>
          </div>

          {/* Location & Maps Section */}
          <div className="space-y-4 p-6 sm:p-8 rounded-3xl bg-card border border-border/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-foreground flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                O'tkazilish joyi
              </h2>
            </div>

            <p className="text-base font-semibold text-foreground bg-muted/30 p-3.5 rounded-xl border border-border/60">
              {event.location}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                variant="outline"
                size="sm"
                asChild
                className="gap-2 rounded-xl text-xs hover:border-primary"
              >
                <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer">
                  <Navigation className="h-3.5 w-3.5 text-blue-500" />
                  Google Maps da ochish
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </Button>

              <Button
                variant="outline"
                size="sm"
                asChild
                className="gap-2 rounded-xl text-xs hover:border-primary"
              >
                <a href={yandexMapsUrl} target="_blank" rel="noopener noreferrer">
                  <Navigation className="h-3.5 w-3.5 text-red-500" />
                  Yandex Maps da ochish
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </Button>
            </div>
          </div>

          {/* Organizer Info & Contact */}
          <div className="p-6 rounded-3xl bg-card border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-lg">
                <Mail className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tashkilotchi bilan aloqa</p>
                <p className="text-sm font-semibold text-foreground">
                  {event.organizer_email}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="rounded-xl text-xs"
            >
              <a href={`mailto:${event.organizer_email}?subject=${encodeURIComponent(event.title)}`}>
                Xabar yo'llash
              </a>
            </Button>
          </div>
        </div>

        {/* Right Column (4 cols): Registration Card & Telegram Actions */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <div className="p-6 sm:p-7 rounded-3xl bg-card border border-border/80 shadow-lg space-y-6">
            <div>
              <span className="text-xs font-semibold text-muted-foreground">Ishtirok etish</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black text-foreground">Bepul</span>
                <span className="text-xs text-muted-foreground">/ erkin qatnashish</span>
              </div>
            </div>

            {/* Capacity Progress Bar */}
            <div className="space-y-2 pt-2 border-t border-border/60">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-primary" /> O'rinlar holati:
                </span>
                <span className="font-bold text-foreground">
                  {event.registered_count} / {event.capacity || 'Cheksiz'}
                </span>
              </div>

              {/* Visual Progress Bar */}
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-500",
                    occupancyPercentage >= 90
                      ? "bg-amber-500"
                      : occupancyPercentage >= 100
                      ? "bg-red-500"
                      : "bg-primary"
                  )}
                  style={{ width: `${occupancyPercentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
                <span>{occupancyPercentage}% to'lgan</span>
                <span className="font-semibold text-primary">
                  {event.available_seats} bo'sh joy
                </span>
              </div>
            </div>

            {/* Registration Actions */}
            <div className="space-y-3 pt-2">
              {isUserRegistered ? (
                /* Already Registered State */
                <div className="space-y-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                    <CheckCircle2 className="h-5 w-5" />
                    <span>Siz ro'yxatdan o'tgansiz!</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sizning arizangiz tasdiqlangan. Chiptangizni "Mening chiptalarim" sahifasidan topishingiz mumkin.
                  </p>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setIsCancelModalOpen(true)}
                    disabled={unregisterMutation.isPending}
                    className="w-full rounded-xl text-xs h-9"
                  >
                    {unregisterMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-1" />
                    ) : null}
                    Arizani bekor qilish
                  </Button>
                </div>
              ) : isClosed || isCompleted ? (
                /* Closed State */
                <div className="p-4 rounded-2xl bg-muted/60 text-center space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {isCompleted ? "Tadbir yakunlangan" : "Ro'yxatga olish yopilgan"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Ushbu tadbirga arizalar qabul qilinmaydi.
                  </p>
                </div>
              ) : isFull ? (
                /* Full State */
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-1">
                  <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                    Barcha o'rinlar band qilingan
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Agar kimdir o'z arizasini bekor qilsa, joy bo'shashi mumkin.
                  </p>
                </div>
              ) : (
                /* Can Register Button */
                <Button
                  type="button"
                  size="lg"
                  onClick={handleRegisterClick}
                  disabled={registerMutation.isPending}
                  className="w-full rounded-2xl font-bold shadow-md hover:shadow-lg transition-all h-12 text-sm"
                >
                  {registerMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Ro'yxatdan o'tilmoqda...
                    </>
                  ) : (
                    "Ro'yxatdan o'tish"
                  )}
                </Button>
              )}
            </div>

            {/* Telegram Integration Quick Actions */}
            <div className="space-y-2 pt-4 border-t border-border/60">
              <span className="text-xs font-semibold text-muted-foreground block mb-2">
                Telegram integratsiyasi:
              </span>

              {/* Share to Telegram */}
              <Button
                type="button"
                variant="outline"
                asChild
                className="w-full justify-center gap-2 rounded-xl text-xs h-9 bg-blue-500/5 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
              >
                <a href={telegramShareUrl} target="_blank" rel="noopener noreferrer">
                  <Send className="h-3.5 w-3.5" />
                  Telegramda ulashish
                </a>
              </Button>

              {/* Open in Bot */}
              <Button
                type="button"
                variant="outline"
                asChild
                className="w-full justify-center gap-2 rounded-xl text-xs h-9 text-muted-foreground hover:text-foreground"
              >
                <a href={telegramBotDeepLink} target="_blank" rel="noopener noreferrer">
                  <Send className="h-3.5 w-3.5 text-primary" />
                  Telegram botda ochish
                </a>
              </Button>

              <p className="text-[11px] text-muted-foreground text-center pt-1 leading-snug">
                💡 Bot tadbirdan 1 kun va 1 soat oldin avtomatik eslatmalar yuboradi.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Cancel Registration Confirmation Dialog */}
      <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              Arizani bekor qilish
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground pt-2">
              Haqiqatan ham "<strong>{event.title}</strong>" tadbiriga yozilgan arizangizni bekor qilmoqchimisiz? Bo'shatilgan o'rin boshqa ishtirokchiga beriladi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCancelModalOpen(false)}
              disabled={unregisterMutation.isPending}
              className="rounded-xl"
            >
              Ortga
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => unregisterMutation.mutate()}
              disabled={unregisterMutation.isPending}
              className="rounded-xl gap-2"
            >
              {unregisterMutation.isPending && (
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
