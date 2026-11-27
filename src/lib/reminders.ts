import { EventItem, EventReminderInfo, ReminderStage } from '../types';
import { formatDate } from './date';

const STORAGE_KEY_SENT_REMINDERS = 'evently_organizer_sent_reminders';

interface StoredReminderState {
  [eventId: number]: {
    sent24h?: boolean;
    sent1h?: boolean;
    sentAt24h?: string;
    sentAt1h?: string;
  };
}

/**
 * Loads stored reminder dispatch state from localStorage.
 */
export function getStoredReminders(): StoredReminderState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SENT_REMINDERS);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Marks a 24h or 1h reminder as sent for an event.
 */
export function setReminderSentState(
  eventId: number,
  type: '24h' | '1h',
  isSent: boolean = true
): void {
  try {
    const current = getStoredReminders();
    if (!current[eventId]) {
      current[eventId] = {};
    }
    if (type === '24h') {
      current[eventId].sent24h = isSent;
      current[eventId].sentAt24h = isSent ? new Date().toISOString() : undefined;
    } else {
      current[eventId].sent1h = isSent;
      current[eventId].sentAt1h = isSent ? new Date().toISOString() : undefined;
    }
    localStorage.setItem(STORAGE_KEY_SENT_REMINDERS, JSON.stringify(current));
    // Dispatch custom event to sync tabs or components
    window.dispatchEvent(new Event('evently-reminder-updated'));
  } catch (err) {
    console.error('Failed to save reminder state to localStorage:', err);
  }
}

/**
 * Returns exact remaining time until the next reminder (24h or 1h)
 */
export function getDetailedTimeToReminder(event: EventItem, customNow?: Date) {
  const now = customNow ? customNow.getTime() : Date.now();
  const startTime = new Date(event.start_at).getTime();

  const reminder24hTime = startTime - 24 * 60 * 60 * 1000;
  const reminder1hTime = startTime - 1 * 60 * 60 * 1000;

  const stored = getStoredReminders()[event.id] || {};
  const is24hSent = Boolean(stored.sent24h);
  const is1hSent = Boolean(stored.sent1h);

  // If already past start
  if (now >= startTime) {
    return {
      nextReminderType: 'none' as const,
      isDueNow: false,
      hours: 0,
      minutes: 0,
      seconds: 0,
      formattedCountdown: "Tadbir boshlangan yoki o'tib ketgan",
      targetDate: new Date(startTime),
    };
  }

  // 1-soatlik oyna ichida (tadbirga 1 soatdan kam vaqt qoldi)
  if (now >= reminder1hTime) {
    const msLeft = Math.max(0, startTime - now);
    const minutes = Math.floor(msLeft / (60 * 1000));
    const seconds = Math.floor((msLeft % (60 * 1000)) / 1000);

    return {
      nextReminderType: '1h' as const,
      isDueNow: !is1hSent,
      hours: 0,
      minutes,
      seconds,
      formattedCountdown: is1hSent
        ? "1-soatlik eslatma yuborildi (tadbir tez orada boshlanadi)"
        : `1-soatlik eslatma vaqti yetdi! (Tadbirgacha ${minutes} daqiqa qoldi)`,
      targetDate: new Date(startTime),
    };
  }

  // 24-soatlik oyna ichida (tadbirga 24 soatdan kam, 1 soatdan ko'p vaqt bor)
  if (now >= reminder24hTime) {
    const msTo1h = reminder1hTime - now;
    const hours = Math.floor(msTo1h / (60 * 60 * 1000));
    const minutes = Math.floor((msTo1h % (60 * 60 * 1000)) / (60 * 1000));
    const seconds = Math.floor((msTo1h % (60 * 1000)) / 1000);

    if (!is24hSent) {
      return {
        nextReminderType: '24h' as const,
        isDueNow: true,
        hours,
        minutes,
        seconds,
        formattedCountdown: `24-soatlik eslatma vaqti yetdi! (1-soatlik eslatmagacha: ${hours} soat ${minutes} daqiqa)`,
        targetDate: new Date(reminder1hTime),
      };
    }

    return {
      nextReminderType: '1h' as const,
      isDueNow: false,
      hours,
      minutes,
      seconds,
      formattedCountdown: `1-soatlik eslatmagacha: ${hours} soat ${minutes} daqiqa qoldi`,
      targetDate: new Date(reminder1hTime),
    };
  }

  // 24-soatlik eslatmagacha vaqt bor (24 soatdan ortiq qolgan)
  const msTo24h = reminder24hTime - now;
  const hours = Math.floor(msTo24h / (60 * 60 * 1000));
  const minutes = Math.floor((msTo24h % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((msTo24h % (60 * 1000)) / 1000);

  return {
    nextReminderType: '24h' as const,
    isDueNow: false,
    hours,
    minutes,
    seconds,
    formattedCountdown: is24hSent
      ? "24-soatlik eslatma allaqachon yuborilgan"
      : `24-soatlik eslatmagacha: ${hours} soat ${minutes} daqiqa qoldi`,
    targetDate: new Date(reminder24hTime),
  };
}

/**
 * Automatically calculates reminder dates, countdowns, and current due stages for an event.
 */
export function calculateEventReminder(
  event: EventItem,
  customNow?: Date
): EventReminderInfo {
  const now = customNow ? customNow.getTime() : Date.now();
  const startTime = new Date(event.start_at).getTime();

  // 24 hours and 1 hour before start
  const reminder24hTime = startTime - 24 * 60 * 60 * 1000;
  const reminder1hTime = startTime - 1 * 60 * 60 * 1000;

  const stored = getStoredReminders()[event.id] || {};
  const is24hSent = Boolean(stored.sent24h);
  const is1hSent = Boolean(stored.sent1h);

  const diffToStart = startTime - now;
  const diffTo24h = reminder24hTime - now;
  const diffTo1h = reminder1hTime - now;

  let stage: ReminderStage = 'scheduled';
  let stageLabel = 'Rejalashtirilgan';
  let countdownText = '';

  if (diffToStart <= 0) {
    stage = 'expired';
    stageLabel = "O'tib ketgan";
    countdownText = "Tadbir boshlangan yoki yakunlangan";
  } else if (is24hSent && is1hSent) {
    stage = 'completed';
    stageLabel = 'Barcha eslatmalar yuborilgan';
    countdownText = 'Barcha eslatmalar yuborildi';
  } else if (diffTo1h <= 0) {
    // Within 1 hour window
    if (!is1hSent) {
      stage = 'due_1h';
      stageLabel = '1-soatlik eslatma vaqti yetdi!';
      const minutesLeft = Math.max(1, Math.round(diffToStart / (60 * 1000)));
      countdownText = `Tadbir boshlanishiga ${minutesLeft} daqiqa qoldi`;
    } else {
      stage = 'completed';
      stageLabel = '1-soatlik eslatma yuborilgan';
      const minutesLeft = Math.max(1, Math.round(diffToStart / (60 * 1000)));
      countdownText = `Tadbir boshlanishiga ${minutesLeft} daqiqa qoldi`;
    }
  } else if (diffTo24h <= 0) {
    // Within 24 hours window
    if (!is24hSent) {
      stage = 'due_24h';
      stageLabel = '24-soatlik eslatma vaqti yetdi!';
      const hoursLeft = Math.max(1, Math.round(diffToStart / (60 * 60 * 1000)));
      countdownText = `Tadbirgacha ${hoursLeft} soat qoldi (1-eslatma vaqti)`;
    } else {
      stage = 'scheduled';
      const hoursTo1h = Math.max(1, Math.round(diffTo1h / (60 * 60 * 1000)));
      stageLabel = '24-soatlik yuborilgan';
      countdownText = `2-eslatmagacha (1-soatlik) ${hoursTo1h} soat qoldi`;
    }
  } else {
    // More than 24 hours away
    stage = 'scheduled';
    const hoursTo24h = Math.round(diffTo24h / (60 * 60 * 1000));
    const daysToStart = (diffToStart / (24 * 60 * 60 * 1000)).toFixed(1);
    stageLabel = 'Kutilmoqda';
    countdownText = `1-eslatmaga ${hoursTo24h} soat qoldi (${daysToStart} kun)`;
  }

  return {
    eventId: event.id,
    eventTitle: event.title,
    startAt: event.start_at,
    reminder24hDate: new Date(reminder24hTime),
    reminder1hDate: new Date(reminder1hTime),
    is24hDue: diffTo24h <= 0 && diffToStart > 0 && diffTo1h > 0, // active 24h window
    is1hDue: diffTo1h <= 0 && diffToStart > 0,
    is24hSent,
    is1hSent,
    sentAt24h: stored.sentAt24h,
    sentAt1h: stored.sentAt1h,
    stage,
    stageLabel,
    countdownText,
  };
}

/**
 * Calculates aggregate reminder statistics across all events.
 */
export function calculateAllRemindersStats(events: EventItem[]) {
  const calculations = events.map((e) => calculateEventReminder(e));

  const total = calculations.length;
  // Events that have an active reminder waiting to be sent
  const dueCount = calculations.filter(
    (c) => (c.stage === 'due_24h' && !c.is24hSent) || (c.stage === 'due_1h' && !c.is1hSent)
  ).length;
  const sentCount = calculations.filter((c) => c.is24hSent || c.is1hSent).length;
  const upcomingCount = calculations.filter((c) => c.stage === 'scheduled').length;

  return {
    total,
    dueCount,
    sentCount,
    upcomingCount,
    calculations,
  };
}

/**
 * Generates ready-to-use Telegram HTML message template for organizers.
 */
export function generateTelegramReminderTemplate(
  event: EventItem,
  type: '24h' | '1h'
): string {
  const is24h = type === '24h';
  const prefix = is24h ? '⏰ <b>24-SOATLIK ESLATMA!</b>' : '⚡ <b>1-SOATLIK TEZKOR ESLATMA!</b>';
  const urgency = is24h
    ? "Tadbir ertaga bo'lib o'tadi, rejalaringizni belgilashni unutmang!"
    : 'Tadbir 1 soatdan so‘ng boshlanadi! Joyingizni band qilish uchun zalga kelish tavsiya etiladi.';

  return `${prefix}

Assalomu alaykum! Siz ro'yxatdan o'tgan tadbir yaqinlashmoqda:

📌 <b>Tadbir:</b> ${event.title}
🗓 <b>Boshlanish vaqti:</b> ${formatDate(event.start_at)}
📍 <b>Manzil:</b> ${event.location}
🎟 <b>Holati:</b> Tasdiqlangan

${urgency}

Saytda QR-chiptangizni ochib, kirishda tekshiruvchiga ko'rsating.
Kechikmang, sizni kutamiz!`;
}
