import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Calendar,
  Sparkles,
  Presentation,
  GraduationCap,
  Layers,
  AlertCircle,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { EventItem, EventType, EventStatus } from '../types';
import { EventCard } from '../components/events/EventCard';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { useDebounce } from '../hooks/useDebounce';
import { cn } from '../lib/utils';
import { usePageTitle } from '../hooks/usePageTitle';

export const EventsPage: React.FC = () => {
  usePageTitle('Tadbirlar katalogi', 'Barcha seminar, trening va master-klasslar to‘plami');
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial states from URL params
  const initialSearch = searchParams.get('search') || '';
  const initialType = (searchParams.get('type') as EventType | 'all') || 'all';
  const initialStatus = (searchParams.get('status') as EventStatus | 'all') || 'all';
  const initialUpcoming = searchParams.get('upcoming') === 'true';
  const initialOrdering = searchParams.get('ordering') || '-created_at';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);

  // States
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedType, setSelectedType] = useState<EventType | 'all'>(initialType);
  const [selectedStatus, setSelectedStatus] = useState<EventStatus | 'all'>(initialStatus);
  const [upcomingOnly, setUpcomingOnly] = useState<boolean>(initialUpcoming);
  const [ordering, setOrdering] = useState<string>(initialOrdering);
  const [currentPage, setCurrentPage] = useState<number>(initialPage > 0 ? initialPage : 1);
  const [showMobileFilters, setShowMobileFilters] = useState<boolean>(false);

  // Debounce search term to avoid spamming the backend API
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Sync state changes back to URL search params
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (selectedType !== 'all') params.set('type', selectedType);
    if (selectedStatus !== 'all') params.set('status', selectedStatus);
    if (upcomingOnly) params.set('upcoming', 'true');
    if (ordering !== '-created_at') params.set('ordering', ordering);
    if (currentPage > 1) params.set('page', currentPage.toString());

    setSearchParams(params, { replace: true });
  }, [debouncedSearch, selectedType, selectedStatus, upcomingOnly, ordering, currentPage, setSearchParams]);

  // Reset page to 1 when any filter changes (except page itself)
  const handleTypeChange = (type: EventType | 'all') => {
    setSelectedType(type);
    setCurrentPage(1);
  };

  const handleStatusChange = (status: EventStatus | 'all') => {
    setSelectedStatus(status);
    setCurrentPage(1);
  };

  const handleUpcomingToggle = () => {
    setUpcomingOnly((prev) => !prev);
    setCurrentPage(1);
  };

  const handleOrderingChange = (order: string) => {
    setOrdering(order);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setSelectedStatus('all');
    setUpcomingOnly(false);
    setOrdering('-created_at');
    setCurrentPage(1);
  };

  const hasActiveFilters = useMemo(() => {
    return (
      debouncedSearch.trim() !== '' ||
      selectedType !== 'all' ||
      selectedStatus !== 'all' ||
      upcomingOnly ||
      ordering !== '-created_at'
    );
  }, [debouncedSearch, selectedType, selectedStatus, upcomingOnly, ordering]);

  // Fetch events from backend API
  const {
    data: eventsData,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'events-catalog',
      currentPage,
      debouncedSearch,
      selectedType,
      selectedStatus,
      upcomingOnly,
      ordering,
    ],
    queryFn: () =>
      eventsApi.getEvents({
        page: currentPage,
        search: debouncedSearch.trim() || undefined,
        event_type: selectedType === 'all' ? undefined : selectedType,
        status: selectedStatus === 'all' ? undefined : selectedStatus,
        upcoming: upcomingOnly ? true : undefined,
        ordering: ordering,
      }),
  });

  const events: EventItem[] = eventsData?.results || [];
  const totalCount = eventsData?.count || 0;
  const pageSize = 10;
  const totalPages = Math.ceil(totalCount / pageSize);

  const eventTypeOptions: Array<{ id: EventType | 'all'; label: string; icon: React.ElementType }> = [
    { id: 'all', label: 'Barchasi', icon: Layers },
    { id: 'masterclass', label: 'Master-klass', icon: Sparkles },
    { id: 'seminar', label: 'Seminar', icon: Presentation },
    { id: 'training', label: 'Trening', icon: GraduationCap },
  ];

  const statusOptions: Array<{ id: EventStatus | 'all'; label: string }> = [
    { id: 'all', label: 'Barcha holatlar' },
    { id: 'open', label: 'Ochiq' },
    { id: 'full', label: "To'lgan" },
    { id: 'closed', label: 'Yopilgan' },
    { id: 'completed', label: 'Yakunlangan' },
  ];

  const orderingOptions = [
    { value: '-created_at', label: 'Eng yangi qo‘shilgan' },
    { value: 'start_at', label: 'Boshlanish vaqti (Eng yaqin)' },
    { value: '-start_at', label: 'Boshlanish vaqti (Eng kech)' },
    { value: 'title', label: 'Nomi bo‘yicha (A-Z)' },
  ];

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 max-w-7xl space-y-8 animate-fade-in">
      {/* 1. Header & Title Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-primary/10 text-primary border border-primary/20">
              Katalog
            </span>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Barcha ommaviy tadbirlar
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Tadbirlar Katalogi
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 max-w-2xl">
            O'zingizga qiziq bo'lgan mavzudagi seminar, master-klass va treninglarni oson qidiring va bepul ro'yxatdan o'ting.
          </p>
        </div>

        {/* Total found badge */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-card border border-border shadow-xs text-xs sm:text-sm text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              Jami:{' '}
              <strong className="font-bold text-primary">
                {isLoading ? '...' : totalCount}
              </strong>{' '}
              ta tadbir
            </span>
          </div>
        </div>
      </div>

      {/* 2. Search & Filter Bar */}
      <div className="space-y-4">
        {/* Main Search and Toggle Row */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Tadbir nomi, tavsif yoki shahar bo'yicha qidiring..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10 pr-10 h-11 bg-card rounded-xl border-border/80 focus:border-primary text-sm shadow-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                aria-label="Qidiruvni tozalash"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Ordering Dropdown */}
          <div className="w-full sm:w-60">
            <select
              value={ordering}
              onChange={(e) => handleOrderingChange(e.target.value)}
              className="w-full h-11 px-3 py-2 rounded-xl bg-card border border-border/80 text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-xs"
            >
              {orderingOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Mobile Filter Toggle Button */}
          <Button
            type="button"
            variant="outline"
            className="sm:hidden h-11 rounded-xl flex items-center gap-2 justify-center"
            onClick={() => setShowMobileFilters((prev) => !prev)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtrlar</span>
            {hasActiveFilters && (
              <span className="h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
        </div>

        {/* Desktop Filter Pills & Controls */}
        <div
          className={cn(
            'flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border/70 shadow-xs',
            !showMobileFilters && 'hidden sm:flex'
          )}
        >
          {/* Left: Event Type Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground mr-1">Turi:</span>
            {eventTypeOptions.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTypeChange(item.id)}
                  className={cn(
                    'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 border',
                    isSelected
                      ? 'bg-primary text-white border-primary shadow-xs'
                      : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-transparent'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Middle: Status & Upcoming */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Select */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Holat:</span>
              <select
                value={selectedStatus}
                onChange={(e) => handleStatusChange(e.target.value as EventStatus | 'all')}
                className="h-8 px-2.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {statusOptions.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Upcoming Checkbox Pill */}
            <button
              type="button"
              onClick={handleUpcomingToggle}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 border',
                upcomingOnly
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground border-transparent'
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Faqat kelgusi</span>
              {upcomingOnly && <CheckCircle2 className="h-3 w-3 ml-0.5" />}
            </button>

            {/* Clear All Filters */}
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Tozalash</span>
              </Button>
            )}
          </div>
        </div>

        {/* Active Filters Summary chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-muted-foreground">Faol filtrlar:</span>
            {debouncedSearch && (
              <Badge variant="secondary" className="gap-1 rounded-lg py-1 px-2">
                Qidiruv: "{debouncedSearch}"
                <X
                  className="h-3 w-3 cursor-pointer hover:text-destructive"
                  onClick={() => setSearchTerm('')}
                />
              </Badge>
            )}
            {selectedType !== 'all' && (
              <Badge variant="secondary" className="gap-1 rounded-lg py-1 px-2 capitalize">
                Tur: {selectedType}
                <X
                  className="h-3 w-3 cursor-pointer hover:text-destructive"
                  onClick={() => handleTypeChange('all')}
                />
              </Badge>
            )}
            {selectedStatus !== 'all' && (
              <Badge variant="secondary" className="gap-1 rounded-lg py-1 px-2">
                Holat: {selectedStatus}
                <X
                  className="h-3 w-3 cursor-pointer hover:text-destructive"
                  onClick={() => handleStatusChange('all')}
                />
              </Badge>
            )}
            {upcomingOnly && (
              <Badge variant="secondary" className="gap-1 rounded-lg py-1 px-2">
                Kelgusi tadbirlar
                <X
                  className="h-3 w-3 cursor-pointer hover:text-destructive"
                  onClick={handleUpcomingToggle}
                />
              </Badge>
            )}
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-primary hover:underline text-xs font-medium ml-1"
            >
              Barchasini bekor qilish
            </button>
          </div>
        )}
      </div>

      {/* 3. Event Cards Grid / Loading / Empty / Error */}
      <div className="relative min-h-[400px]">
        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl border border-border/80 bg-card p-4 space-y-4"
              >
                <Skeleton className="h-40 w-full rounded-xl" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                </div>
                <div className="pt-2 border-t border-border/50 flex justify-between">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="p-12 text-center rounded-3xl border border-destructive/30 bg-destructive/5 space-y-4 max-w-lg mx-auto">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
            <h3 className="text-lg font-bold text-foreground">
              Tadbirlarni yuklashda xatolik yuz berdi
            </h3>
            <p className="text-sm text-muted-foreground">
              Server bilan bog'lanishda muammo bo'ldi. Iltimos, internet aloqasini tekshiring va qayta urinib ko'ring.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => refetch()}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Qayta urinish
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && events.length === 0 && (
          <div className="p-16 text-center rounded-3xl border border-border/60 bg-card space-y-4 max-w-md mx-auto animate-fade-in">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <Calendar className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Hech qanday tadbir topilmadi</h3>
            <p className="text-sm text-muted-foreground">
              Qidiruv so'rovi yoki tanlangan filtrlar bo'yicha tadbirlar mavjud emas. Filtrlarni o'zgartirib ko'ring.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="default"
                onClick={handleClearFilters}
                className="gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Filtrlarni tozalash
              </Button>
            )}
          </div>
        )}

        {/* Results Grid */}
        {!isLoading && !isError && events.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>

      {/* 4. Pagination */}
      {!isLoading && !isError && totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border/60">
          <p className="text-xs sm:text-sm text-muted-foreground order-2 sm:order-1">
            Ko'rsatilmoqda:{' '}
            <span className="font-semibold text-foreground">
              {(currentPage - 1) * pageSize + 1} -{' '}
              {Math.min(currentPage * pageSize, totalCount)}
            </span>{' '}
            / Jami <span className="font-semibold text-foreground">{totalCount}</span>
          </p>

          <div className="flex items-center gap-2 order-1 sm:order-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage <= 1 || isFetching}
              onClick={() => {
                setCurrentPage((prev) => Math.max(prev - 1, 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="gap-1 rounded-xl text-xs h-9 px-3"
            >
              <ChevronLeft className="h-4 w-4" />
              Oldingi
            </Button>

            <div className="flex items-center gap-1 px-2 text-xs font-semibold text-muted-foreground">
              <span>{currentPage}</span>
              <span>/</span>
              <span>{totalPages}</span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={currentPage >= totalPages || isFetching}
              onClick={() => {
                setCurrentPage((prev) => Math.min(prev + 1, totalPages));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="gap-1 rounded-xl text-xs h-9 px-3"
            >
              Keyingi
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
