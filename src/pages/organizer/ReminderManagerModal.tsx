import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Clock,
  CheckCircle2,
  Copy,
  Check,
  Calendar,
  Sparkles,
  Info,
  Send,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { EventItem } from '../../types';
import { formatDate } from '../../lib/date';
import { eventsApi } from '../../api/events';
import {
  calculateEventReminder,
  setReminderSentState,
  generateTelegramReminderTemplate,
  getDetailedTimeToReminder,
} from '../../lib/reminders';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog';

interface ReminderManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
  onStateChange?: () => void;
}

export const ReminderManagerModal: React.FC<ReminderManagerModalProps> = ({
  isOpen,
  onClose,
  event,
  onStateChange,
}) => {
  const [copiedType, setCopiedType] = useState<'24h' | '1h' | null>(null);
  const [sendingType, setSendingType] = useState<'24h' | '1h' | null>(null);
  const [tick, setTick] = useState(0);

  // Auto-refresh countdown every second while open
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const reminderInfo = useMemo(() => {
    if (!event) return null;
    return calculateEventReminder(event);
  }, [event, isOpen, tick]);

  const detailedCountdown = useMemo(() => {
    if (!event) return null;
    return getDetailedTimeToReminder(event);
  }, [event, isOpen, tick]);

  if (!event || !reminderInfo) return null;

  const handleToggleSent = async (type: '24h' | '1h', currentSent: boolean) => {
    if (currentSent) {
      setReminderSentState(event.id, type, false);
      toast.info(`Eslatma holati bekor qilindi.`);
      if (onStateChange) onStateChange();
      return;
    }

    setSendingType(type);
    try {
      // Backend orqali ro'yxatdan o'tgan barcha qatnashuvchilarga jonli Telegram xabarini yuborish
      const res = await eventsApi.sendReminders(event.id, type);
      setReminderSentState(event.id, type, true);
      if (res && res.sent_count > 0) {
        toast.success(`✅ Telegram bot orqali ${res.sent_count} ta qatnashuvchiga eslatma yuborildi!`);
      } else {
        toast.success(`Eslatma holati belgilandi. (Telegram ulagan yangi qatnashuvchilar yo'q yoki avval yuborilgan)`);
      }
    } catch {
      // Fallback
      setReminderSentState(event.id, type, true);
      toast.success(`${type === '24h' ? '24-soatlik' : '1-soatlik'} eslatma yuborildi deb belgilandi!`);
    } finally {
      setSendingType(null);
      if (onStateChange) onStateChange();
    }
  };

  const handleCopyTemplate = (type: '24h' | '1h') => {
    const text = generateTelegramReminderTemplate(event, type);
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    toast.success("Telegram xabarnomasi nusxalandi! Bot yoki guruhga yuborishingiz mumkin.");
    setTimeout(() => setCopiedType(null), 2500);
  };

  const handleShareToTelegram = (type: '24h' | '1h') => {
    const text = generateTelegramReminderTemplate(event, type);
    const tgUrl = `https://t.me/share/url?text=${encodeURIComponent(text)}`;
    window.open(tgUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl rounded-3xl border-white/20 p-6 shadow-2xl space-y-6">
        <DialogHeader className="space-y-2 border-b pb-4 border-border/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-extrabold text-foreground flex items-center gap-2">
                Telegram Eslatmalari Boshqaruvi
                <Badge variant="outline" className="text-xs text-primary border-primary/30">
                  <Sparkles className="w-3 h-3 mr-1" /> Avto-hisoblash
                </Badge>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground truncate max-w-md">
                "{event.title}" uchun avtomatik vaqt hisoblagich
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Current Event Countdown Status Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-purple-500/10 border border-sky-500/20 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-sky-500" />
              Tadbir boshlanishi: <strong>{formatDate(event.start_at)}</strong>
            </span>
            <Badge
              className={`text-xs px-2.5 py-0.5 font-bold ${
                reminderInfo.stage === 'due_1h' || reminderInfo.stage === 'due_24h'
                  ? 'bg-amber-500 text-white animate-pulse'
                  : reminderInfo.stage === 'completed'
                  ? 'bg-emerald-500 text-white'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {reminderInfo.stageLabel}
            </Badge>
          </div>

          {/* Live countdown timer */}
          {detailedCountdown && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-card/70 border border-border/60 text-xs">
              <Clock className="w-4 h-4 text-sky-500 animate-spin-slow shrink-0" />
              <div className="flex flex-wrap items-center gap-1 font-mono">
                <span className="text-muted-foreground">Eslatmagacha qolgan vaqt:</span>
                <strong className="text-foreground text-xs sm:text-sm text-primary">
                  {detailedCountdown.hours} soat {detailedCountdown.minutes} daqiqa {detailedCountdown.seconds} soniya
                </strong>
                <span className="text-muted-foreground text-[11px]">
                  ({detailedCountdown.formattedCountdown})
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Info className="w-3.5 h-3.5 text-indigo-500" />
            <span>{reminderInfo.countdownText}</span>
          </div>
        </div>

        {/* Reminders Grid (24h & 1h) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: 24h Reminder */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                1-Eslatma (24 soat oldin)
              </span>
              <Badge
                variant={reminderInfo.is24hSent ? 'default' : reminderInfo.is24hDue ? 'destructive' : 'secondary'}
                className="text-[10px] py-0 px-2 font-semibold"
              >
                {reminderInfo.is24hSent
                  ? 'Yuborilgan'
                  : reminderInfo.is24hDue
                  ? 'Vaqti yetdi!'
                  : 'Rejalashtirilgan'}
              </Badge>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-muted-foreground">
                Rejalashtirilgan vaqt:
              </p>
              <p className="font-semibold text-foreground">
                {formatDate(reminderInfo.reminder24hDate.toISOString())}
              </p>
              {reminderInfo.sentAt24h && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5">
                  ✓ Yuborilgan: {formatDate(reminderInfo.sentAt24h)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopyTemplate('24h')}
                className="flex-1 text-xs h-8 gap-1.5"
              >
                {copiedType === '24h' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Nusxalandi</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Xabar matni</span>
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => handleShareToTelegram('24h')}
                title="Telegramda ulashish"
                className="text-xs h-8 px-2.5 text-sky-600 border-sky-500/30 hover:bg-sky-500/10 gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Telegram</span>
              </Button>

              <Button
                size="sm"
                variant={reminderInfo.is24hSent ? 'secondary' : 'default'}
                disabled={sendingType === '24h'}
                onClick={() => handleToggleSent('24h', reminderInfo.is24hSent)}
                className="text-xs h-8 gap-1 font-semibold"
              >
                {sendingType === '24h' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{reminderInfo.is24hSent ? 'Bekor qilish' : 'Yuborish'}</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Card 2: 1h Reminder */}
          <div className="rounded-2xl border border-border/80 bg-card p-4 space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                2-Eslatma (1 soat oldin)
              </span>
              <Badge
                variant={reminderInfo.is1hSent ? 'default' : reminderInfo.is1hDue ? 'destructive' : 'secondary'}
                className="text-[10px] py-0 px-2 font-semibold"
              >
                {reminderInfo.is1hSent
                  ? 'Yuborilgan'
                  : reminderInfo.is1hDue
                  ? 'Vaqti yetdi!'
                  : 'Rejalashtirilgan'}
              </Badge>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-muted-foreground">
                Rejalashtirilgan vaqt:
              </p>
              <p className="font-semibold text-foreground">
                {formatDate(reminderInfo.reminder1hDate.toISOString())}
              </p>
              {reminderInfo.sentAt1h && (
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-0.5">
                  ✓ Yuborilgan: {formatDate(reminderInfo.sentAt1h)}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleCopyTemplate('1h')}
                className="flex-1 text-xs h-8 gap-1.5"
              >
                {copiedType === '1h' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Nusxalandi</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Xabar matni</span>
                  </>
                )}
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => handleShareToTelegram('1h')}
                title="Telegramda ulashish"
                className="text-xs h-8 px-2.5 text-sky-600 border-sky-500/30 hover:bg-sky-500/10 gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Telegram</span>
              </Button>

              <Button
                size="sm"
                variant={reminderInfo.is1hSent ? 'secondary' : 'default'}
                disabled={sendingType === '1h'}
                onClick={() => handleToggleSent('1h', reminderInfo.is1hSent)}
                className="text-xs h-8 gap-1 font-semibold"
              >
                {sendingType === '1h' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Yuborilmoqda...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{reminderInfo.is1hSent ? 'Bekor qilish' : 'Yuborish'}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Organizer Tips Notice */}
        <div className="p-3.5 rounded-2xl bg-muted/50 border border-border/60 flex items-start gap-3 text-xs text-muted-foreground">
          <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Avtomatik hisoblash:</strong> Tizim tadbirning aniq boshlanish sanasi asosida
            eslatma muddatlarini soniyagacha hisoblaydi. Telegram bot ulangan barcha qatnashuvchilarga
            tadbirlar oldidan avtomatik eslatmalar yuboriladi yoki admin xabarni nusxalab to'g'ridan-to'g'ri
            tarqatishi mumkin.
          </p>
        </div>

        <div className="flex justify-end pt-2">
          <Button onClick={onClose} className="rounded-xl px-6 text-xs h-9">
            Tushundim / Yopish
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
