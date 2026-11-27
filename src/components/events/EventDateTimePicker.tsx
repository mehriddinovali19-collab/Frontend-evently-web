import React, { useState, useMemo } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  Layers,
} from 'lucide-react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

interface EventDateTimePickerProps {
  startAt: string; // Format: YYYY-MM-DDTHH:mm
  endAt: string;   // Format: YYYY-MM-DDTHH:mm
  onChange: (startAt: string, endAt: string) => void;
  error?: string;
}

// Helpers for date/time math in local time
function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function dateToYMD(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateToHM(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function combineYMDHM(dateStr: string, timeStr: string): string {
  if (!dateStr || !timeStr) return '';
  return `${dateStr}T${timeStr}`;
}

// Uzbek weekday names and month names
const UZ_WEEKDAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const UZ_MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'
];

export const EventDateTimePicker: React.FC<EventDateTimePickerProps> = ({
  startAt,
  endAt,
  onChange,
  error,
}) => {
  // Parse initial values
  const parseStart = useMemo(() => {
    if (!startAt) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      return {
        date: dateToYMD(tomorrow),
        time: '10:00',
      };
    }
    const [d, t] = startAt.split('T');
    return { date: d || '', time: t ? t.slice(0, 5) : '10:00' };
  }, [startAt]);

  const parseEnd = useMemo(() => {
    if (!endAt) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(12, 0, 0, 0);
      return {
        date: dateToYMD(tomorrow),
        time: '12:00',
      };
    }
    const [d, t] = endAt.split('T');
    return { date: d || '', time: t ? t.slice(0, 5) : '12:00' };
  }, [endAt]);

  // Mode: single-day (same day for start and end) vs multi-day
  const isInitialMultiDay = Boolean(parseStart.date && parseEnd.date && parseStart.date !== parseEnd.date);
  const [isMultiDay, setIsMultiDay] = useState<boolean>(isInitialMultiDay);

  // Today string for min date
  const todayStr = useMemo(() => dateToYMD(new Date()), []);

  // Quick preset dates generator
  const quickDates = useMemo(() => {
    const list = [];
    const now = new Date();

    // Today
    const today = new Date(now);
    list.push({ label: 'Bugun', date: dateToYMD(today), sub: `${today.getDate()}-${UZ_MONTHS[today.getMonth()]}` });

    // Tomorrow
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    list.push({ label: 'Ertaga', date: dateToYMD(tomorrow), sub: `${tomorrow.getDate()}-${UZ_MONTHS[tomorrow.getMonth()]}` });

    // Next Saturday
    const saturday = new Date(now);
    const daysUntilSat = (6 - saturday.getDay() + 7) % 7 || 7;
    saturday.setDate(saturday.getDate() + daysUntilSat);
    list.push({ label: 'Shanba', date: dateToYMD(saturday), sub: `${saturday.getDate()}-${UZ_MONTHS[saturday.getMonth()]}` });

    // Next Sunday
    const sunday = new Date(now);
    const daysUntilSun = (7 - sunday.getDay() + 7) % 7 || 7;
    sunday.setDate(sunday.getDate() + daysUntilSun);
    list.push({ label: 'Yakshanba', date: dateToYMD(sunday), sub: `${sunday.getDate()}-${UZ_MONTHS[sunday.getMonth()]}` });

    // Next Monday
    const monday = new Date(now);
    const daysUntilMon = (1 - monday.getDay() + 7) % 7 || 7;
    monday.setDate(monday.getDate() + daysUntilMon);
    list.push({ label: 'Dushanba', date: dateToYMD(monday), sub: `${monday.getDate()}-${UZ_MONTHS[monday.getMonth()]}` });

    return list;
  }, []);

  // Quick start times
  const popularTimes = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '18:00', '19:00', '20:00'];

  // Durations (in minutes)
  const durationOptions = [
    { label: '1 soat', mins: 60 },
    { label: '1.5 soat', mins: 90 },
    { label: '2 soat', mins: 120 },
    { label: '3 soat', mins: 180 },
    { label: '4 soat', mins: 240 },
    { label: 'Kun bo‘yi', mins: 480 },
  ];

  // Handler for Start Date change
  const handleStartDateChange = (newDate: string) => {
    const newStart = combineYMDHM(newDate, parseStart.time);
    if (!isMultiDay) {
      // Keep end on same date
      const newEnd = combineYMDHM(newDate, parseEnd.time);
      onChange(newStart, newEnd);
    } else {
      // If end date is now before start date, sync end date to start date
      if (parseEnd.date < newDate) {
        onChange(newStart, combineYMDHM(newDate, parseEnd.time));
      } else {
        onChange(newStart, combineYMDHM(parseEnd.date, parseEnd.time));
      }
    }
  };

  // Handler for Start Time change
  const handleStartTimeChange = (newTime: string) => {
    const newStart = combineYMDHM(parseStart.date, newTime);

    if (!isMultiDay) {
      // Maintain duration or push end time ahead if end time <= new start time
      const [sh, sm] = newTime.split(':').map(Number);
      const [eh, em] = parseEnd.time.split(':').map(Number);
      const startMinutes = sh * 60 + sm;
      const endMinutes = eh * 60 + em;

      if (endMinutes <= startMinutes) {
        // Automatically make end time start + 2 hours
        const newEndMin = Math.min(23 * 60 + 59, startMinutes + 120);
        const endH = Math.floor(newEndMin / 60);
        const endM = newEndMin % 60;
        const newEndTime = `${pad(endH)}:${pad(endM)}`;
        onChange(newStart, combineYMDHM(parseStart.date, newEndTime));
        return;
      }
    }
    onChange(newStart, combineYMDHM(isMultiDay ? parseEnd.date : parseStart.date, parseEnd.time));
  };

  // Handler for applying duration
  const applyDuration = (mins: number) => {
    const [sh, sm] = parseStart.time.split(':').map(Number);
    const startMinsTotal = sh * 60 + sm;
    const endMinsTotal = startMinsTotal + mins;

    if (!isMultiDay) {
      if (endMinsTotal < 24 * 60) {
        const eh = Math.floor(endMinsTotal / 60);
        const em = endMinsTotal % 60;
        const newEndTime = `${pad(eh)}:${pad(em)}`;
        onChange(combineYMDHM(parseStart.date, parseStart.time), combineYMDHM(parseStart.date, newEndTime));
      } else {
        // Spills into next day -> automatically switch to multi-day or cap at 23:59
        const daysToAdd = Math.floor(endMinsTotal / (24 * 60));
        const remMins = endMinsTotal % (24 * 60);
        const eh = Math.floor(remMins / 60);
        const em = remMins % 60;
        const sDate = new Date(parseStart.date);
        sDate.setDate(sDate.getDate() + daysToAdd);
        setIsMultiDay(true);
        onChange(
          combineYMDHM(parseStart.date, parseStart.time),
          combineYMDHM(dateToYMD(sDate), `${pad(eh)}:${pad(em)}`)
        );
      }
    } else {
      const s = new Date(`${parseStart.date}T${parseStart.time}`);
      const e = new Date(s.getTime() + mins * 60 * 1000);
      onChange(
        combineYMDHM(parseStart.date, parseStart.time),
        combineYMDHM(dateToYMD(e), dateToHM(e))
      );
    }
  };

  // Handler for End Time change
  const handleEndTimeChange = (newTime: string) => {
    const endDate = isMultiDay ? parseEnd.date : parseStart.date;
    onChange(combineYMDHM(parseStart.date, parseStart.time), combineYMDHM(endDate, newTime));
  };

  // Handler for End Date change (in multi-day mode)
  const handleEndDateChange = (newDate: string) => {
    onChange(combineYMDHM(parseStart.date, parseStart.time), combineYMDHM(newDate, parseEnd.time));
  };

  // Calculation of human readable preview
  const preview = useMemo(() => {
    if (!parseStart.date || !parseStart.time || !parseEnd.date || !parseEnd.time) {
      return null;
    }
    const s = new Date(`${parseStart.date}T${parseStart.time}`);
    const e = new Date(`${isMultiDay ? parseEnd.date : parseStart.date}T${parseEnd.time}`);

    if (isNaN(s.getTime()) || isNaN(e.getTime())) return null;

    const isValid = e > s;
    const diffMs = e.getTime() - s.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    let durationText = '';
    if (diffHours > 0) durationText += `${diffHours} soat `;
    if (diffMins > 0) durationText += `${diffMins} daqiqa`;
    if (!durationText) durationText = '0 daqiqa';

    const sDay = UZ_WEEKDAYS[s.getDay()];
    const sMonth = UZ_MONTHS[s.getMonth()];
    const sDateText = `${s.getFullYear()}-yil ${s.getDate()}-${sMonth}, ${sDay}`;

    let fullText = '';
    if (!isMultiDay || parseStart.date === parseEnd.date) {
      fullText = `${sDateText} • ${parseStart.time} dan ${parseEnd.time} gacha (${durationText})`;
    } else {
      const eDay = UZ_WEEKDAYS[e.getDay()];
      const eMonth = UZ_MONTHS[e.getMonth()];
      const eDateText = `${e.getFullYear()}-yil ${e.getDate()}-${eMonth}, ${eDay}`;
      fullText = `${sDateText} ${parseStart.time} ➔ ${eDateText} ${parseEnd.time} (${durationText})`;
    }

    return {
      isValid,
      fullText,
      durationText,
      sDateText,
      diffHours,
    };
  }, [parseStart, parseEnd, isMultiDay]);

  return (
    <div className="space-y-4 rounded-2xl border border-border/80 bg-muted/20 p-4 transition-all">
      {/* Header and Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-foreground">Tadbir vaqti va sanasi</h4>
            <p className="text-[11px] text-muted-foreground">
              Qatnashuvchilarga xabarnomalar shu vaqt bo‘yicha yuboriladi
            </p>
          </div>
        </div>

        {/* Toggle Single-day vs Multi-day */}
        <div className="inline-flex items-center rounded-xl bg-background p-1 border border-border shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setIsMultiDay(false);
              onChange(
                combineYMDHM(parseStart.date, parseStart.time),
                combineYMDHM(parseStart.date, parseEnd.time)
              );
            }}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
              !isMultiDay
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Bir kunlik
          </button>
          <button
            type="button"
            onClick={() => setIsMultiDay(true)}
            className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
              isMultiDay
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Ko‘p kunlik
          </button>
        </div>
      </div>

      {/* Quick Date Presets */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-semibold text-muted-foreground">Tezkor sana tanlash:</Label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickDates.map((item) => {
            const isSelected = parseStart.date === item.date;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleStartDateChange(item.date)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  isSelected
                    ? 'border-primary bg-primary/10 text-primary font-bold shadow-2xs'
                    : 'border-border/70 bg-card hover:bg-muted text-foreground'
                }`}
              >
                <span>{item.label}</span>
                <span className="text-[10px] opacity-60">({item.sub})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Date & Time Input Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        {/* Start Column */}
        <div className="space-y-2 rounded-xl bg-card p-3 border border-border/60 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Boshlanish vaqti
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {/* Start Date */}
            <div className="col-span-3 space-y-1">
              <Label htmlFor="start_date_input" className="text-[11px] text-muted-foreground">
                Sana
              </Label>
              <Input
                id="start_date_input"
                type="date"
                min={todayStr}
                value={parseStart.date}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="h-10 text-xs font-semibold rounded-lg bg-background"
              />
            </div>

            {/* Start Time */}
            <div className="col-span-2 space-y-1">
              <Label htmlFor="start_time_input" className="text-[11px] text-muted-foreground">
                Soat
              </Label>
              <Input
                id="start_time_input"
                type="time"
                value={parseStart.time}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className="h-10 text-xs font-bold rounded-lg bg-background"
              />
            </div>
          </div>

          {/* Quick Start Time Chips */}
          <div className="pt-1">
            <p className="text-[10px] text-muted-foreground mb-1">Qulay soatlar:</p>
            <div className="flex flex-wrap gap-1">
              {popularTimes.map((time) => {
                const isSelected = parseStart.time === time;
                return (
                  <button
                    key={time}
                    type="button"
                    onClick={() => handleStartTimeChange(time)}
                    className={`px-2 py-0.5 rounded-lg text-[11px] border transition-all ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary font-bold'
                        : 'bg-muted/50 border-border/60 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {time}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* End Column */}
        <div className="space-y-2 rounded-xl bg-card p-3 border border-border/60 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              Tugash vaqti
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {/* End Date (shown or disabled based on mode) */}
            <div className="col-span-3 space-y-1">
              <Label htmlFor="end_date_input" className="text-[11px] text-muted-foreground">
                {isMultiDay ? 'Tugash sanasi' : 'Sana (shu kun)'}
              </Label>
              <Input
                id="end_date_input"
                type="date"
                min={parseStart.date || todayStr}
                value={isMultiDay ? parseEnd.date : parseStart.date}
                disabled={!isMultiDay}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className={`h-10 text-xs font-semibold rounded-lg bg-background ${
                  !isMultiDay ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              />
            </div>

            {/* End Time */}
            <div className="col-span-2 space-y-1">
              <Label htmlFor="end_time_input" className="text-[11px] text-muted-foreground">
                Soat
              </Label>
              <Input
                id="end_time_input"
                type="time"
                value={parseEnd.time}
                onChange={(e) => handleEndTimeChange(e.target.value)}
                className="h-10 text-xs font-bold rounded-lg bg-background"
              />
            </div>
          </div>

          {/* Quick Duration Chips */}
          <div className="pt-1">
            <p className="text-[10px] text-muted-foreground mb-1">Tezkor davomiylik:</p>
            <div className="flex flex-wrap gap-1">
              {durationOptions.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => applyDuration(opt.mins)}
                  className="px-2 py-0.5 rounded-lg text-[11px] border border-border/60 bg-muted/40 hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-all font-medium text-foreground"
                >
                  +{opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Preview & Validation Indicator */}
      {preview && (
        <div
          className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs transition-all ${
            preview.isValid
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-800 dark:text-emerald-300'
              : 'bg-destructive/10 border-destructive/20 text-destructive'
          }`}
        >
          {preview.isValid ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-destructive" />
          )}

          <div className="flex-1 space-y-0.5">
            <p className="font-semibold leading-relaxed">
              {preview.isValid ? preview.fullText : "Xato: Tugash vaqti boshlanish vaqtidan keyin bo'lishi shart!"}
            </p>
            {preview.isValid && (
              <p className="text-[11px] opacity-80">
                Ushbu vaqt serverga mahalliy vaqt mintaqangizda (Toshkent / UTC+5) to'g'ri uzatiladi.
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-destructive font-medium flex items-center gap-1">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </p>
      )}
    </div>
  );
};
