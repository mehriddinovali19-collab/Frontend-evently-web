import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Sparkles,
  ArrowRight,
  Send,
  Users,
  MapPin,
  Clock,
  Layers,
  Compass,
  AlertCircle,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { eventsApi } from '../api/events';
import { EventItem, EventType } from '../types';
import { EventCard } from '../components/events/EventCard';
import { EventCover } from '../components/events/EventCover';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { formatShortDate } from '../lib/date';
import { usePageTitle } from '../hooks/usePageTitle';

export const HomePage: React.FC = () => {
  usePageTitle('Bosh sahifa', "O'zbekistondagi eng dolzarb IT va biznes tadbirlariga bepul ro'yxatdan o'ting");
  const { isAuthenticated } = useAuth();
  const [selectedType, setSelectedType] = useState<EventType | 'all'>('all');

  // 1. Fetch upcoming events with category filter
  const {
    data: upcomingEventsData,
    isLoading: isLoadingUpcoming,
    isError: isErrorUpcoming,
    refetch: refetchUpcoming,
  } = useQuery({
    queryKey: ['upcoming-events-grid', selectedType],
    queryFn: () =>
      eventsApi.getEvents({
        upcoming: true,
        event_type: selectedType === 'all' ? undefined : selectedType,
        page: 1,
      }),
  });

  // Closest upcoming event for hero preview
  const nextEvent: EventItem | undefined = upcomingEventsData?.results?.[0];
  const isLoadingNext = isLoadingUpcoming;

  // 2. Fetch latest created events
  const {
    data: latestEventsData,
    isLoading: isLoadingLatest,
  } = useQuery({
    queryKey: ['latest-events'],
    queryFn: () => eventsApi.getEvents({ ordering: '-created_at', page: 1 }),
  });

  // Categories config
  const categories: Array<{ id: EventType | 'all'; label: string; icon: React.ElementType }> = [
    { id: 'all', label: 'Barchasi', icon: Layers },
    { id: 'masterclass', label: 'Master-klasslar', icon: Sparkles },
    { id: 'seminar', label: 'Seminarlar', icon: Compass },
    { id: 'training', label: 'Treninglar', icon: Users },
  ];

  return (
    <div className="w-full space-y-16 animate-fade-in">
      {/* ================= 1. FULL-SCREEN HERO ================= */}
      <section className="relative w-full min-h-[82vh] lg:min-h-[88vh] flex items-center justify-center overflow-hidden border-b border-border/60 -mt-8">
        {/* Ambient atmospheric lighting flares */}
        <div className="absolute -left-20 top-1/4 h-96 w-96 rounded-full bg-primary-500/25 blur-3xl pointer-events-none" />
        <div className="absolute right-10 bottom-10 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-transparent to-background/40 pointer-events-none" />

        {/* Content Container */}
        <div className="relative z-10 container mx-auto px-4 py-16 sm:px-8 max-w-6xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headline & Action Buttons */}
            <div className="lg:col-span-7 space-y-6 p-6 sm:p-9 rounded-3xl bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl border border-white/50 dark:border-white/10 shadow-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary dark:bg-black/40 dark:border-white/20 dark:text-indigo-200 text-xs font-semibold backdrop-blur-md shadow-xs">
                <Sparkles className="h-3.5 w-3.5 text-primary dark:text-primary-400" />
                <span>O'zbekistondagi yetakchi IT va Biznes tadbirlari</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-950 dark:text-white leading-[1.1]">
                Bilim oling, aloqalar o'rnating va{' '}
                <span className="bg-gradient-to-r from-primary-600 via-indigo-600 to-violet-600 dark:from-indigo-300 dark:via-primary-300 dark:to-violet-300 bg-clip-text text-transparent">
                  tajriba oshiring
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-700 dark:text-slate-200 leading-relaxed max-w-xl font-medium">
                Eng so'nggi master-klasslar, seminarlar va amaliy treninglarni kashf qiling.
                Bir zumda bepul ro'yxatdan o'ting va Telegram orqali avtomatik eslatmalar oling.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                {isAuthenticated ? (
                  <>
                    <Button asChild size="lg" className="rounded-2xl gap-2 shadow-glow bg-gradient-to-r from-primary-600 to-indigo-600 text-white hover:opacity-95 text-base font-bold h-12 px-7">
                      <Link to="/events">
                        <span>Tadbirlarni ko'rish</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="outline" size="lg" asChild className="rounded-2xl gap-2 bg-card/90 border-border text-foreground hover:bg-muted dark:bg-black/40 dark:border-white/30 dark:text-white dark:hover:bg-white/20 text-base font-medium h-12 px-6">
                      <Link to="/my-tickets">
                        <Ticket className="h-4 w-4" />
                        <span>Mening chiptalarim</span>
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild size="lg" className="rounded-2xl gap-2 shadow-glow bg-gradient-to-r from-primary-600 to-indigo-600 text-white hover:opacity-95 text-base font-bold h-12 px-7">
                      <Link to="/events">
                        <span>Tadbirlarni ko'rish</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button variant="outline" size="lg" asChild className="rounded-2xl gap-2 bg-card/90 border-border text-foreground hover:bg-muted dark:bg-black/40 dark:border-white/30 dark:text-white dark:hover:bg-white/20 text-base font-medium h-12 px-6">
                      <Link to="/register">
                        <span>Ro'yxatdan o'tish</span>
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Right Column: Floating Closest Event Preview Card */}
            <div className="lg:col-span-5 relative">
              {/* Soft Ambient Violet Glow */}
              <div className="absolute -inset-2 bg-gradient-to-tr from-primary-500/35 via-violet-500/30 to-indigo-500/35 rounded-3xl blur-2xl pointer-events-none" />

              <div className="relative rounded-3xl border border-white/20 bg-slate-950/75 backdrop-blur-2xl p-5 shadow-2xl transition-all hover:scale-[1.01] text-white">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-primary-400" /> Eng yaqin tadbir
                  </span>
                  <span className="text-[11px] text-slate-300">Kutilmoqda</span>
                </div>

                {isLoadingNext ? (
                  <div className="space-y-3">
                    <Skeleton className="h-32 w-full rounded-2xl bg-white/10" />
                    <Skeleton className="h-6 w-3/4 rounded-xl bg-white/10" />
                    <Skeleton className="h-4 w-1/2 rounded-lg bg-white/10" />
                    <Skeleton className="h-10 w-full rounded-xl bg-white/10" />
                  </div>
                ) : nextEvent ? (
                  <div className="space-y-4">
                    <EventCover
                      type={nextEvent.event_type}
                      showBadge={true}
                      className="h-36 w-full shadow-lg"
                    />

                    <div className="space-y-2">
                      <h3 className="font-bold text-lg text-white line-clamp-1">
                        {nextEvent.title}
                      </h3>

                      <div className="space-y-1.5 text-xs text-slate-200">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          <span>{formatShortDate(nextEvent.start_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          <span className="truncate">{nextEvent.location}</span>
                        </div>
                      </div>

                      {/* Available Seats Indicator */}
                      <div className="pt-2">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">Bo'sh o'rinlar</span>
                          <span className="font-semibold text-white">
                            {nextEvent.available_seats} ta mavjud
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-primary-400 to-indigo-400 rounded-full shadow-glow"
                            style={{
                              width: nextEvent.capacity
                                ? `${Math.min(
                                    100,
                                    Math.round(
                                      (nextEvent.registered_count / nextEvent.capacity) * 100
                                    )
                                  )}%`
                              : '35%',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <Button asChild className="w-full h-11 rounded-xl shadow-glow bg-gradient-to-r from-primary-600 to-indigo-600 hover:opacity-95 text-white font-semibold">
                      <Link to={`/events/${nextEvent.id}`}>Batafsil ma'lumot</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-2">
                    <Calendar className="h-10 w-10 text-slate-400 mx-auto opacity-50" />
                    <p className="text-sm font-medium text-white">Hozircha yaqin tadbirlar yo'q</p>
                    <p className="text-xs text-slate-300">Tez kunda yangi tadbirlar e'lon qilinadi</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= LOWER SECTIONS CONTAINER ================= */}
      <div className="container mx-auto px-4 sm:px-8 max-w-6xl space-y-16">

      {/* ================= 2. STATS ROW (3 Real Data Cards) ================= */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Stat 1: Upcoming Events count */}
        <div className="p-6 rounded-2xl border border-border/80 bg-card shadow-soft flex items-center space-x-4">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-foreground block">
              {upcomingEventsData?.count ?? '...'} ta
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              Rejalashtirilgan kelgusi tadbirlar
            </span>
          </div>
        </div>

        {/* Stat 2: Event Types count */}
        <div className="p-6 rounded-2xl border border-border/80 bg-card shadow-soft flex items-center space-x-4">
          <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-foreground block">3 xil</span>
            <span className="text-xs text-muted-foreground font-medium">
              Seminar, Master-klass va Trening
            </span>
          </div>
        </div>

        {/* Stat 3: Telegram Reminders */}
        <div className="p-6 rounded-2xl border border-border/80 bg-card shadow-soft flex items-center space-x-4">
          <div className="h-12 w-12 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
            <Send className="h-6 w-6" />
          </div>
          <div>
            <span className="text-2xl font-extrabold text-foreground block">Bepul</span>
            <span className="text-xs text-muted-foreground font-medium">
              Telegram orqali 1 kun va 1 soat oldin
            </span>
          </div>
        </div>
      </section>

      {/* ================= 3. UPCOMING EVENTS & CATEGORY CHIPS ================= */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              Kutilayotgan tadbirlar
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              O'zingizga qiziq yo'nalishni tanlang va ro'yxatdan o'ting
            </p>
          </div>

          <Link
            to="/events"
            className="text-sm font-semibold text-primary hover:text-primary-600 flex items-center gap-1 group"
          >
            <span>Barchasini ko'rish</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Category Chips Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedType === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedType(cat.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap border ${
                  isSelected
                    ? 'bg-primary text-white border-primary shadow-soft'
                    : 'bg-card text-muted-foreground border-border hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Events Grid */}
        {isLoadingUpcoming ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="rounded-2xl border border-border p-4 space-y-3">
                <Skeleton className="h-40 w-full rounded-2xl" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-full rounded-xl" />
              </div>
            ))}
          </div>
        ) : isErrorUpcoming ? (
          <div className="p-8 rounded-3xl border border-destructive/20 bg-destructive/5 text-center space-y-3">
            <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
            <h3 className="font-bold text-foreground">Tadbirlarni yuklashda xatolik yuz berdi</h3>
            <p className="text-xs text-muted-foreground">Iltimos, qayta urinib ko'ring.</p>
            <Button variant="outline" size="sm" onClick={() => refetchUpcoming()} className="gap-2">
              <RefreshCw className="h-3.5 w-3.5" /> Qayta yuklash
            </Button>
          </div>
        ) : upcomingEventsData?.results && upcomingEventsData.results.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEventsData.results.map((evt) => (
              <EventCard key={evt.id} event={evt} />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center rounded-3xl border border-border/60 bg-muted/20 space-y-3">
            <Compass className="h-12 w-12 text-muted-foreground mx-auto opacity-50" />
            <h3 className="font-bold text-base text-foreground">Ushbu toifada tadbirlar topilmadi</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Boshqa toifani tanlab ko'ring yoki barcha tadbirlar katalogiga o'ting.
            </p>
            <Button variant="outline" size="sm" onClick={() => setSelectedType('all')}>
              Barcha tadbirlarni ko'rish
            </Button>
          </div>
        )}
      </section>

      {/* ================= 4. QANDAY ISHLAYDI? (3 Steps) ================= */}
      <section className="space-y-8 pt-8 border-t border-border/80">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <Badge variant="outline">Oddiy va qulay</Badge>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Evently qanday ishlaydi?
          </h2>
          <p className="text-sm text-muted-foreground">
            3 ta oson qadamda o'zingizga ma'qul tadbirga qatnashing
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="relative p-6 rounded-3xl border border-border/80 bg-card shadow-soft space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary font-extrabold text-lg flex items-center justify-center">
              1
            </div>
            <h3 className="font-bold text-lg text-foreground">Tadbirni tanlang</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              O'zingizga qiziq mavzu, sana va qulay joylashuv bo'yicha mos tadbirlarni qidiring va tanlang.
            </p>
          </div>

          {/* Step 2 */}
          <div className="relative p-6 rounded-3xl border border-border/80 bg-card shadow-soft space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-500 font-extrabold text-lg flex items-center justify-center">
              2
            </div>
            <h3 className="font-bold text-lg text-foreground">Ro'yxatdan o'ting</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              1 ta tugmani bosish orqali joyingizni band qiling va shaxsiy elektron chiptangizga ega bo'ling.
            </p>
          </div>

          {/* Step 3 */}
          <div className="relative p-6 rounded-3xl border border-border/80 bg-card shadow-soft space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-sky-500/10 text-sky-500 font-extrabold text-lg flex items-center justify-center">
              3
            </div>
            <h3 className="font-bold text-lg text-foreground">Telegramda eslatma oling</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Tadbir boshlanishidan 1 kun va 1 soat oldin botimiz sizga qatnashish haqida eslatma yuboradi.
            </p>
          </div>
        </div>
      </section>

      {/* ================= 5. SO'NGGI E'LON QILINGAN TADBIRLAR ================= */}
      {latestEventsData?.results && latestEventsData.results.length > 0 && (
        <section className="space-y-6 pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              Yangi qo'shilgan tadbirlar
            </h2>
            <Link to="/events" className="text-xs text-primary font-semibold hover:underline">
              Barchasi →
            </Link>
          </div>

          {isLoadingLatest ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-56 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {latestEventsData.results.slice(0, 3).map((evt) => (
                <EventCard key={evt.id} event={evt} />
              ))}
            </div>
          )}
        </section>
      )}
      </div>
    </div>
  );
};
