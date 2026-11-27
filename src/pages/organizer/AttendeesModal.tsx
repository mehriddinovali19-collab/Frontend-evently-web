import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Search,
  Mail,
  Phone,
  X,
  RotateCcw,
  AlertCircle,
  FileSpreadsheet,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import { eventsApi } from '../../api/events';
import { EventItem, ParticipantItem } from '../../types';
import { formatDate } from '../../lib/date';
import { normalizeParticipants, exportParticipantsToCSV } from '../../lib/participants';
import { getEventCheckedInIds, isAttendeeCheckedIn } from '../../lib/attendance';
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
} from '../../components/ui/dialog';

interface AttendeesModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
}

export const AttendeesModal: React.FC<AttendeesModalProps> = ({
  isOpen,
  onClose,
  event,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch participants
  const {
    data: participantsData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['event-participants', event?.id],
    queryFn: () => (event ? eventsApi.getEventParticipants(event.id) : []),
    enabled: isOpen && Boolean(event?.id),
  });

  // Normalize participants list from backend response
  const participants: ParticipantItem[] = useMemo(() => {
    return normalizeParticipants(participantsData);
  }, [participantsData]);

  // Load persisted check-in IDs from localStorage
  const checkedInIds = useMemo(() => {
    return event?.id ? getEventCheckedInIds(event.id) : new Set<number>();
  }, [event?.id, isOpen]);

  const checkedInCount = useMemo(() => {
    return participants.filter((p) => isAttendeeCheckedIn(p, checkedInIds)).length;
  }, [participants, checkedInIds]);

  // Search filtering
  const filteredParticipants = useMemo(() => {
    if (!searchTerm.trim()) return participants;
    const q = searchTerm.toLowerCase();
    return participants.filter(
      (p) =>
        p.full_name?.toLowerCase().includes(q) ||
        p.first_name?.toLowerCase().includes(q) ||
        p.last_name?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q) ||
        p.phone_number?.includes(q) ||
        String(p.registration_id || p.id).includes(q) ||
        String(p.user_id).includes(q)
    );
  }, [participants, searchTerm]);

  // Export to CSV Function
  const handleExportCSV = () => {
    if (participants.length === 0) {
      toast.info("Eksport qilish uchun qatnashuvchilar mavjud emas.");
      return;
    }

    try {
      exportParticipantsToCSV(participants, event?.title || 'tadbir', {
        checkedInIds,
        filenamePrefix: 'qatnashuvchilar',
      });
      toast.success(
        `${participants.length} nafar qatnashuvchi CSV faylga muvaffaqiyatli yuklandi!`
      );
    } catch (err) {
      console.error('CSV eksport xatosi:', err);
      toast.error('CSV faylni yaratishda xatolik yuz berdi');
    }
  };

  if (!event) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 rounded-3xl bg-card/95 border-border shadow-2xl backdrop-blur-xl">
        {/* Header */}
        <DialogHeader className="p-6 pb-4 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-extrabold text-foreground truncate max-w-md">
                  Qatnashuvchilar Ro'yxati
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground truncate max-w-md">
                  {event.title}
                </DialogDescription>
              </div>
            </div>

            {/* CSV Export Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              disabled={isLoading || participants.length === 0}
              className="gap-2 rounded-xl text-xs h-9 px-4 shrink-0 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
              <span>CSV ga eksport qilish</span>
            </Button>
          </div>

          {/* Quick Search & Count Filter */}
          <div className="flex items-center gap-3 pt-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Ism, email, telefon yoki chipta ID bo'yicha qidiring..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs rounded-xl"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge variant="secondary" className="h-9 px-3 text-xs rounded-xl font-medium">
                Jami: <strong className="ml-1 text-primary">{participants.length}</strong>
              </Badge>
              <Badge variant="outline" className="h-9 px-3 text-xs rounded-xl font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5">
                Zalda: <strong className="ml-1">{checkedInCount}</strong>
              </Badge>
            </div>
          </div>
        </DialogHeader>

        {/* Content Body (Table) */}
        <div className="flex-1 overflow-y-auto p-6 min-h-[300px]">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-2xl border border-border/70 bg-card"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-28" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && isError && (
            <div className="p-8 text-center space-y-3 max-w-sm mx-auto">
              <AlertCircle className="h-10 w-10 text-destructive mx-auto" />
              <p className="text-sm font-semibold">Qatnashuvchilarni yuklashda xatolik</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" /> Qayta urinish
              </Button>
            </div>
          )}

          {!isLoading && !isError && participants.length === 0 && (
            <div className="p-12 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-muted/60 text-muted-foreground mx-auto flex items-center justify-center">
                <Users className="h-6 w-6" />
              </div>
              <h4 className="text-base font-bold text-foreground">Hozircha hech kim ro'yxatdan o'tmagan</h4>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                Ishtirokchilar tadbirga yozilishni boshlagach, ularning barcha ma'lumotlari shu yerda ko'rinadi.
              </p>
            </div>
          )}

          {!isLoading && !isError && participants.length > 0 && filteredParticipants.length === 0 && (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-foreground">"{searchTerm}" bo'yicha hech kim topilmadi</p>
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-xs text-primary hover:underline font-medium"
              >
                Qidiruvni tozalash
              </button>
            </div>
          )}

          {!isLoading && !isError && filteredParticipants.length > 0 && (
            <div className="rounded-2xl border border-border/70 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border/70 text-muted-foreground font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Ishtirokchi</th>
                      <th className="py-3 px-4">Aloqa</th>
                      <th className="py-3 px-4">Sana</th>
                      <th className="py-3 px-4">Davomat</th>
                      <th className="py-3 px-4">Eslatma</th>
                      <th className="py-3 px-4 text-right">Holat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 bg-card">
                    {filteredParticipants.map((p, idx) => {
                      const displayName =
                        p.full_name ||
                        (p.first_name || p.last_name
                          ? `${p.first_name || ''} ${p.last_name || ''}`.trim()
                          : p.email || 'Ismsiz qatnashuvchi');

                      const isCheckedIn = isAttendeeCheckedIn(p, checkedInIds);

                      return (
                        <tr key={p.id || idx} className="hover:bg-muted/30 transition-colors">
                          <td className="py-3 px-4 font-mono text-muted-foreground">{idx + 1}</td>
                          <td className="py-3 px-4">
                            <p className="font-bold text-foreground">
                              {displayName}
                            </p>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              Chipta ID: #{p.registration_id || p.id}
                            </span>
                          </td>
                          <td className="py-3 px-4 space-y-0.5">
                            <p className="text-muted-foreground flex items-center gap-1">
                              <Mail className="h-3 w-3 text-primary shrink-0" />
                              <span>{p.email || "Email ko'rsatilmagan"}</span>
                            </p>
                            <p className="text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3 text-emerald-500 shrink-0" />
                              <span>{p.phone_number || "Telefon ko'rsatilmagan"}</span>
                            </p>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground whitespace-nowrap">
                            {p.registered_at ? formatDate(p.registered_at) : "Noma'lum"}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {isCheckedIn ? (
                              <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] py-0.5 px-2 font-semibold">
                                Zalda
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] py-0.5 px-2 font-normal text-muted-foreground">
                                Kutilmoqda
                              </Badge>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge
                              variant={p.reminder_sent ? 'default' : 'secondary'}
                              className="text-[10px] py-0 px-2 font-semibold flex items-center gap-1 w-fit"
                            >
                              <Bell className="w-2.5 h-2.5" />
                              {p.reminder_sent ? 'Yuborilgan' : 'Avtomatik'}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Badge variant="success" className="text-[10px] py-0 px-2 font-semibold">
                              {p.status === 'confirmed' ? 'Tasdiqlangan' : p.status || 'Faol'}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
