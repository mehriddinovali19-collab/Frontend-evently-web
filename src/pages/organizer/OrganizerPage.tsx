import React, { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Users,
  CheckCircle,
  TrendingUp,
  Plus,
  Search,
  Edit3,
  Trash2,
  Lock,
  QrCode,
  FileSpreadsheet,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  MapPin,
  Clock,
  Sparkles,
  Bell,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { eventsApi } from '../../api/events';
import { EventItem, EventStatus } from '../../types';
import { formatDate } from '../../lib/date';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Skeleton } from '../../components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';

// Modals
import { EventFormModal } from './EventFormModal';
import { AttendeesModal } from './AttendeesModal';
import { CheckInModal } from './CheckInModal';
import { ReminderManagerModal } from './ReminderManagerModal';
import { calculateEventReminder, calculateAllRemindersStats } from '../../lib/reminders';
import { usePageTitle } from '../../hooks/usePageTitle';

const PIE_COLORS = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4'];

const eventTypeLabels: Record<string, string> = {
  seminar: 'Seminar',
  masterclass: 'Master-klass',
  training: 'Trening',
};

const statusLabels: Record<EventStatus, { label: string; className: string }> = {
  open: {
    label: 'Faol (Ochiq)',
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  },
  full: {
    label: "To'lgan",
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  closed: {
    label: 'Yopilgan',
    className: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
  },
  cancelled: {
    label: 'Bekor qilingan',
    className: 'bg-destructive/10 text-destructive border-destructive/20',
  },
  completed: {
    label: 'Tugagan',
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  },
};

export const OrganizerPage: React.FC = () => {
  usePageTitle('Tashkilotchi paneli', "Tadbirlarni boshqarish, ishtirokchilar ro'yxati va tahlillar");
  const queryClient = useQueryClient();

  // Search and status filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedEventForEdit, setSelectedEventForEdit] = useState<EventItem | null>(null);

  const [isAttendeesOpen, setIsAttendeesOpen] = useState(false);
  const [selectedEventForAttendees, setSelectedEventForAttendees] = useState<EventItem | null>(null);

  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [selectedEventForCheckIn, setSelectedEventForCheckIn] = useState<EventItem | null>(null);

  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [selectedEventForReminder, setSelectedEventForReminder] = useState<EventItem | null>(null);
  const [reminderVersion, setReminderVersion] = useState(0);

  // Sync reminder state immediately when updated
  useEffect(() => {
    const handleReminderUpdate = () => {
      setReminderVersion((v) => v + 1);
    };
    window.addEventListener('evently-reminder-updated', handleReminderUpdate);
    return () => {
      window.removeEventListener('evently-reminder-updated', handleReminderUpdate);
    };
  }, []);

  // Delete & Close confirmation state
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [eventToClose, setEventToClose] = useState<EventItem | null>(null);

  // Fetch events
  const {
    data: eventsData,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => eventsApi.getEvents(),
  });

  const events: EventItem[] = useMemo(() => {
    if (!eventsData) return [];
    if (Array.isArray(eventsData)) return eventsData;
    if (eventsData.results) return eventsData.results;
    return [];
  }, [eventsData]);

  // Mutations
  const deleteMutation = useMutation({
    mutationFn: (id: number) => eventsApi.deleteEvent(id),
    onSuccess: () => {
      toast.success("Tadbir muvaffaqiyatli o'chirildi");
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setEventToDelete(null);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || "Tadbirni o'chirishda xatolik yuz berdi";
      toast.error(msg);
    },
  });

  const closeMutation = useMutation({
    mutationFn: (id: number) => eventsApi.closeEvent(id),
    onSuccess: () => {
      toast.success("Tadbir ro'yxatga olish uchun yopildi");
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setEventToClose(null);
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.detail || 'Tadbirni yopishda xatolik yuz berdi';
      toast.error(msg);
    },
  });

  // Filtered events
  const filteredEvents = useMemo(() => {
    const now = new Date();
    return events.map((e) => {
      const isExpired = new Date(e.start_at) <= now;
      const effectiveStatus: EventStatus =
        (e.status === 'open' || e.status === 'full') && isExpired ? 'closed' : e.status;
      return {
        ...e,
        isExpired,
        effectiveStatus,
      };
    }).filter((e) => {
      const matchSearch =
        searchTerm === '' ||
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.location.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'all' || e.effectiveStatus === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [events, searchTerm, statusFilter]);

  // Statistics calculation
  const stats = useMemo(() => {
    const now = new Date();
    const totalEvents = events.length;
    const activeEvents = events.filter((e) => e.status === 'open' && new Date(e.start_at) > now).length;
    const totalAttendees = events.reduce((sum, e) => sum + (e.registered_count || 0), 0);
    const totalCapacity = events.reduce((sum, e) => sum + (e.capacity || 0), 0);

    const occupancyRate =
      totalCapacity > 0 ? Math.round((totalAttendees / totalCapacity) * 100) : 0;

    const reminderStats = calculateAllRemindersStats(events);

    return {
      totalEvents,
      activeEvents,
      totalAttendees,
      occupancyRate,
      reminderStats,
    };
  }, [events, reminderVersion]);

  // Recharts Data: Registrations vs Capacity per Event (Top 6)
  const barChartData = useMemo(() => {
    return events.slice(0, 7).map((e) => ({
      name: e.title.length > 15 ? e.title.substring(0, 15) + '...' : e.title,
      qatnashuvchilar: e.registered_count || 0,
      sigim: e.capacity || 0,
    }));
  }, [events]);

  // Recharts Data: Event Type Distribution
  const pieChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    events.forEach((e) => {
      const type = e.event_type || 'boshqa';
      counts[type] = (counts[type] || 0) + 1;
    });

    return Object.entries(counts).map(([type, count]) => ({
      name: eventTypeLabels[type] || type,
      value: count,
    }));
  }, [events]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 animate-fade-in-up">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-primary border-primary/30">
                <Sparkles className="w-3 h-3 mr-1" />
                Tashkilotchi Boshqaruv Markazi
              </Badge>
              <Badge variant="secondary" className="text-xs">
                Admin Rejimi
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              Tadbirlarni Boshqarish Paneli
            </h1>
            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              Yangi tadbirlar yarating, qatnashuvchilar ro'yxatini yuklab oling, chiptalarni QR-kod
              orqali tekshiring va to'liq tahliliy ma'lumotlarni kuzatib boring.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isRefetching}
              className="gap-1.5 h-10 border-border/80 hover:bg-muted/60"
            >
              <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
              Yangilash
            </Button>
            <Button
              onClick={() => {
                setSelectedEventForEdit(null);
                setIsFormOpen(true);
              }}
              className="gap-2 h-10 px-5 shadow-lg shadow-primary/20 font-semibold"
            >
              <Plus className="w-4 h-4" />
              Yangi tadbir yaratish
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Events */}
        <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Jami Tadbirlar
            </span>
            <span className="text-2xl font-black text-foreground">{stats.totalEvents}</span>
          </div>
        </div>

        {/* Active Events */}
        <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Faol Tadbirlar
            </span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {stats.activeEvents}
            </span>
          </div>
        </div>

        {/* Total Attendees */}
        <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Jami Qatnashuvchilar
            </span>
            <span className="text-2xl font-black text-foreground">{stats.totalAttendees}</span>
          </div>
        </div>

        {/* Occupancy Rate */}
        <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              O'rtacha To'lish Foizi
            </span>
            <span className="text-2xl font-black text-foreground">{stats.occupancyRate}%</span>
          </div>
        </div>

        {/* Telegram Reminders KPI */}
        <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-5 shadow-md flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
            <Bell className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
              Telegram Eslatmalar
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-sky-500">
                {stats.reminderStats.dueCount > 0 ? `${stats.reminderStats.dueCount} ta vaqti` : `${stats.reminderStats.sentCount} ta`}
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">
                {stats.reminderStats.dueCount > 0 ? "yetgan" : "yuborilgan"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Charts (Recharts) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* BarChart: Registrations vs Capacity */}
        <div className="lg:col-span-2 rounded-3xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Tadbirlar To'lish Darajasi (Qatnashuvchilar vs Sig'im)
              </h3>
              <p className="text-xs text-muted-foreground">
                Har bir tadbirning joriy ro'yxatdan o'tganlar soni va umumiy sig'imi
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              Top tadbirlar
            </Badge>
          </div>

          <div className="h-64 w-full pt-4">
            {events.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                Grafik chizish uchun tadbirlar mavjud emas
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={11} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={11} tickLine={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="qatnashuvchilar"
                    name="Qatnashuvchilar"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="sigim"
                    name="Umumiy sig'im"
                    fill="#e2e8f0"
                    opacity={0.5}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* PieChart: Event Types Distribution */}
        <div className="rounded-3xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-6 shadow-xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground">Tadbirlar Turlari Taqsimoti</h3>
            <p className="text-xs text-muted-foreground">
              Seminar, Master-klass va Treninglar nisbati
            </p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {events.length === 0 ? (
              <div className="text-sm text-muted-foreground">Tadbirlar mavjud emas</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieChartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.95)',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Events Management Table Section */}
      <div className="rounded-3xl border border-white/20 dark:border-white/10 bg-white/94 dark:bg-slate-900/85 backdrop-blur-md p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-foreground">Tadbirlar Ro'yxati</h2>
            <p className="text-xs text-muted-foreground">
              Tadbirlarni tahrirlash, qatnashuvchilarni ko'rish va boshqarish
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Nomi yoki manzili bo'yicha..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-10 bg-background/70 text-xs"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-10 px-3 rounded-md text-xs border border-input bg-background/70 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">Barcha holatlar</option>
              <option value="open">Faol (Ochiq)</option>
              <option value="closed">Yopilgan</option>
              <option value="full">To'lgan</option>
              <option value="completed">Tugagan</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-12 space-y-3">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <p className="text-sm text-destructive font-medium">
              Tadbirlar ro'yxatini yuklashda xatolik yuz berdi
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Qayta urinish
            </Button>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="text-center py-16 space-y-4 border border-dashed rounded-3xl">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto opacity-50" />
            <div className="space-y-1">
              <h4 className="font-bold text-foreground">Tadbirlar topilmadi</h4>
              <p className="text-xs text-muted-foreground">
                Qidiruv shartlariga mos tadbir yo'q yoki hali yangi tadbir qo'shilmagan
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setSelectedEventForEdit(null);
                setIsFormOpen(true);
              }}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Birinchi tadbirni yaratish
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border/50">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border/50 bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3.5 px-4">Tadbir Nomi & Joy</th>
                  <th className="py-3.5 px-3">Turi</th>
                  <th className="py-3.5 px-3">Sana & Vaqt</th>
                  <th className="py-3.5 px-3">Bandlik / Sig'im</th>
                  <th className="py-3.5 px-3">Holati</th>
                  <th className="py-3.5 px-4 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredEvents.map((evt) => {
                  const statusInfo = evt.isExpired && evt.status !== 'cancelled' ? {
                    label: 'Yopilgan (Tugagan)',
                    className: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
                  } : (statusLabels[evt.effectiveStatus] || statusLabels[evt.status] || {
                    label: evt.status,
                    className: '',
                  });
                  const percent =
                    evt.capacity && evt.capacity > 0
                      ? Math.min(100, Math.round(((evt.registered_count || 0) / evt.capacity) * 100))
                      : 0;

                  return (
                    <tr
                      key={evt.id}
                      className="transition-colors hover:bg-muted/30 group"
                    >
                      {/* Title & Location */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="space-y-1">
                          <Link
                            to={`/events/${evt.id}`}
                            className="font-bold text-sm text-foreground hover:text-primary transition-colors flex items-center gap-1.5 group-hover:underline"
                          >
                            {evt.title}
                            <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </Link>
                          <div className="flex items-center gap-1 text-[11px] text-muted-foreground line-clamp-1">
                            <MapPin className="w-3 h-3 text-muted-foreground shrink-0" />
                            {evt.location}
                          </div>
                        </div>
                      </td>

                      {/* Event Type */}
                      <td className="py-3.5 px-3">
                        <Badge variant="secondary" className="capitalize text-[11px]">
                          {eventTypeLabels[evt.event_type] || evt.event_type}
                        </Badge>
                      </td>

                      {/* Start Date */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-muted-foreground font-medium">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDate(evt.start_at)}
                        </div>
                      </td>

                      {/* Registered / Capacity */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="space-y-1 w-28">
                          <div className="flex justify-between text-[11px] font-semibold">
                            <span>{evt.registered_count || 0} kishi</span>
                            <span className="text-muted-foreground">/ {evt.capacity || '∞'}</span>
                          </div>
                          {evt.capacity ? (
                            <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  percent >= 90
                                    ? 'bg-rose-500'
                                    : percent >= 60
                                    ? 'bg-amber-500'
                                    : 'bg-primary'
                                }`}
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          ) : null}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <Badge className={`text-[10px] py-0.5 px-2 ${statusInfo.className}`}>
                          {statusInfo.label}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Reminders & Auto Countdown */}
                          {(() => {
                            const rem = calculateEventReminder(evt);
                            const isUrgent = rem.stage === 'due_24h' || rem.stage === 'due_1h';
                            return (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedEventForReminder(evt);
                                  setIsReminderOpen(true);
                                }}
                                title={`Telegram eslatmalari: ${rem.stageLabel}`}
                                className={`h-8 px-2 gap-1 text-xs ${
                                  isUrgent
                                    ? 'text-amber-500 hover:bg-amber-500/10 font-bold'
                                    : 'text-sky-500 hover:bg-sky-500/10'
                                }`}
                              >
                                <Bell className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Eslatma</span>
                              </Button>
                            );
                          })()}

                          {/* Attendees & CSV */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedEventForAttendees(evt);
                              setIsAttendeesOpen(true);
                            }}
                            title="Qatnashuvchilar va CSV eksport"
                            className="h-8 px-2 text-primary hover:bg-primary/10 gap-1 text-xs"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Qatnashuvchilar</span>
                          </Button>

                          {/* Check-in */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedEventForCheckIn(evt);
                              setIsCheckInOpen(true);
                            }}
                            title="Chiptalarni tekshirish (Check-in)"
                            className="h-8 px-2 text-emerald-600 hover:bg-emerald-500/10 gap-1 text-xs"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Check-in</span>
                          </Button>

                          {/* Edit */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedEventForEdit(evt);
                              setIsFormOpen(true);
                            }}
                            title="Tahrirlash"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>

                          {/* Close (if open) */}
                          {evt.status === 'open' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEventToClose(evt)}
                              title="Tadbirni yopish"
                              className="h-8 w-8 p-0 text-amber-600 hover:bg-amber-500/10"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </Button>
                          )}

                          {/* Delete */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEventToDelete(evt)}
                            title="O'chirish"
                            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODALS */}
      {/* 1. Create / Edit Event Modal */}
      <EventFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setSelectedEventForEdit(null);
        }}
        initialData={selectedEventForEdit}
      />

      {/* 2. Attendees & CSV Export Modal */}
      <AttendeesModal
        isOpen={isAttendeesOpen}
        onClose={() => {
          setIsAttendeesOpen(false);
          setSelectedEventForAttendees(null);
        }}
        event={selectedEventForAttendees}
      />

      {/* 3. Check-In & Ticket Verification Modal */}
      <CheckInModal
        isOpen={isCheckInOpen}
        onClose={() => {
          setIsCheckInOpen(false);
          setSelectedEventForCheckIn(null);
        }}
        event={selectedEventForCheckIn}
      />

      {/* 3.5. Telegram Reminder Manager & Auto-Calculation Modal */}
      <ReminderManagerModal
        isOpen={isReminderOpen}
        onClose={() => {
          setIsReminderOpen(false);
          setSelectedEventForReminder(null);
        }}
        event={selectedEventForReminder}
        onStateChange={() => {
          setReminderVersion((v) => v + 1);
          refetch();
        }}
      />

      {/* 4. Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(eventToDelete)}
        onOpenChange={(open) => !open && setEventToDelete(null)}
      >
        <DialogContent className="max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-2">
              <Trash2 className="w-6 h-6" />
            </div>
            <DialogTitle>Tadbirni o'chirishni tasdiqlaysizmi?</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              "<span className="font-semibold text-foreground">{eventToDelete?.title}</span>" tadbiri va
              unga bog'liq barcha qatnashuvchilar ma'lumotlari butunlay o'chiriladi. Bu amalni qaytarib bo'lmaydi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              onClick={() => setEventToDelete(null)}
              disabled={deleteMutation.isPending}
            >
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              onClick={() => eventToDelete && deleteMutation.mutate(eventToDelete.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "O'chirilmoqda..." : "Ha, o'chirilsin"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 5. Close Event Confirmation Dialog */}
      <Dialog
        open={Boolean(eventToClose)}
        onOpenChange={(open) => !open && setEventToClose(null)}
      >
        <DialogContent className="max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-2">
              <Lock className="w-6 h-6" />
            </div>
            <DialogTitle>Tadbirni ro'yxatga olish uchun yopmoqchimisiz?</DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              "<span className="font-semibold text-foreground">{eventToClose?.title}</span>" holati
              "closed" ga o'zgartiriladi va yangi foydalanuvchilar ro'yxatdan o'ta olmaydi.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button
              variant="outline"
              onClick={() => setEventToClose(null)}
              disabled={closeMutation.isPending}
            >
              Bekor qilish
            </Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white"
              onClick={() => eventToClose && closeMutation.mutate(eventToClose.id)}
              disabled={closeMutation.isPending}
            >
              {closeMutation.isPending ? "Yopilmoqda..." : "Ha, tadbirni yopish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
