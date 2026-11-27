import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Users,
  Sparkles,
  Loader2,
  GraduationCap,
  Presentation,
  Building2,
  Video,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { eventsApi } from '../../api/events';
import { CreateEventPayload, EventItem } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { EventDateTimePicker } from '../../components/events/EventDateTimePicker';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/dialog';

const eventSchema = z
  .object({
    title: z.string().min(3, "Sarlavha kamida 3 ta belgidan iborat bo'lishi kerak"),
    description: z.string().min(10, "Tavsif kamida 10 ta belgidan iborat bo'lishi kerak"),
    event_type: z.enum(['seminar', 'masterclass', 'training'] as const, {
      required_error: 'Tadbir turini tanlang',
    }),
    location: z.string().min(3, "O'tkazilish joyi manzili kiritilishi shart"),
    start_at: z.string().min(1, 'Boshlanish vaqti kiritilishi shart'),
    end_at: z.string().min(1, 'Tugash vaqti kiritilishi shart'),
    capacity: z.coerce.number().min(1, "Sig'im kamida 1 ta bo'lishi kerak"),
  })
  .refine(
    (data) => {
      const start = new Date(data.start_at);
      const end = new Date(data.end_at);
      return end > start;
    },
    {
      message: "Tugash vaqti boshlanish vaqtidan keyin bo'lishi shart",
      path: ['end_at'],
    }
  );

type EventFormValues = z.infer<typeof eventSchema>;

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventToEdit?: EventItem | null;
  initialData?: EventItem | null;
}

// Format ISO string or Date to datetime-local input format (YYYY-MM-DDTHH:mm)
function formatToDateTimeLocal(input?: string | Date): string {
  if (!input) return '';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  onClose,
  eventToEdit,
  initialData,
}) => {
  const queryClient = useQueryClient();
  const targetEvent = eventToEdit ?? initialData;
  const isEditing = Boolean(targetEvent);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      title: '',
      description: '',
      event_type: 'masterclass',
      location: '',
      start_at: '',
      end_at: '',
      capacity: 50,
    },
  });

  const watchStartAt = watch('start_at');
  const watchEndAt = watch('end_at');
  const watchEventType = watch('event_type');
  const watchDescription = watch('description') || '';

  // Reset or fill form when modal opens or targetEvent changes
  useEffect(() => {
    if (isOpen) {
      if (targetEvent) {
        reset({
          title: targetEvent.title,
          description: targetEvent.description,
          event_type: targetEvent.event_type,
          location: targetEvent.location,
          start_at: formatToDateTimeLocal(targetEvent.start_at),
          end_at: formatToDateTimeLocal(targetEvent.end_at),
          capacity: targetEvent.capacity || 50,
        });
      } else {
        // Default start at tomorrow 10:00, end at tomorrow 12:00
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);

        const tomorrowEnd = new Date(tomorrow);
        tomorrowEnd.setHours(12, 0, 0, 0);

        reset({
          title: '',
          description: '',
          event_type: 'masterclass',
          location: '',
          start_at: formatToDateTimeLocal(tomorrow),
          end_at: formatToDateTimeLocal(tomorrowEnd),
          capacity: 50,
        });
      }
    }
  }, [isOpen, targetEvent, reset]);

  // Create or Update Mutation
  const saveMutation = useMutation({
    mutationFn: async (data: EventFormValues) => {
      // Convert to ISO 8601 string
      const payload: CreateEventPayload = {
        ...data,
        start_at: new Date(data.start_at).toISOString(),
        end_at: new Date(data.end_at).toISOString(),
      };

      if (isEditing && targetEvent) {
        return await eventsApi.updateEvent(targetEvent.id, payload);
      } else {
        return await eventsApi.createEvent(payload);
      }
    },
    onSuccess: (savedEvent) => {
      toast.success(
        isEditing
          ? `"${savedEvent.title}" tadbiri muvaffaqiyatli tahrirlandi!`
          : `"${savedEvent.title}" tadbiri muvaffaqiyatli yaratildi!`
      );
      queryClient.invalidateQueries({ queryKey: ['events-catalog'] });
      queryClient.invalidateQueries({ queryKey: ['organizer-events'] });
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['upcoming-events-grid'] });
      queryClient.invalidateQueries({ queryKey: ['latest-events'] });
      if (isEditing && targetEvent) {
        queryClient.invalidateQueries({ queryKey: ['event-detail', targetEvent.id] });
      }
      onClose();
    },
    onError: (err: any) => {
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        Object.values(err?.response?.data || {})?.[0] ||
        "Tadbirni saqlashda xatolik yuz berdi.";
      toast.error(typeof detail === 'string' ? detail : "Xatolik yuz berdi");
    },
  });

  const onSubmit = (values: EventFormValues) => {
    saveMutation.mutate(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 rounded-3xl bg-card/95 border-border shadow-2xl backdrop-blur-xl">
        <DialogHeader className="p-6 pb-2 text-left border-b border-border/60">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-extrabold text-foreground">
                {isEditing ? 'Tadbirni Tahrirlash' : 'Yangi Tadbir Yaratish'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Barcha maydonlarni to'ldiring va tadbirni e'lon qiling.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-xs font-bold text-foreground">
              Tadbir nomi (Sarlavha) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Masalan: Sun'iy Intellekt va LLM larni amaliyotda qo'llash"
              className="h-11 rounded-xl text-sm font-medium shadow-2xs"
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-destructive font-medium">{errors.title.message}</p>
            )}
          </div>

          {/* Event Type Interactive Cards */}
          <div className="space-y-2">
            <Label className="text-xs font-bold text-foreground">
              Tadbir formati va turi <span className="text-destructive">*</span>
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  id: 'masterclass',
                  title: 'Master-klass',
                  desc: 'Amaliy mahorat darsi',
                  icon: Sparkles,
                  color: 'indigo',
                },
                {
                  id: 'seminar',
                  title: 'Seminar',
                  desc: 'Taqdimot va tahlil',
                  icon: Presentation,
                  color: 'blue',
                },
                {
                  id: 'training',
                  title: 'Trening',
                  desc: 'Intensiv ko‘nikma',
                  icon: GraduationCap,
                  color: 'emerald',
                },
              ].map((item) => {
                const isSelected = watchEventType === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setValue('event_type', item.id as any, { shouldValidate: true })}
                    className={`relative flex flex-col items-start p-3.5 rounded-2xl border text-left transition-all duration-200 ${
                      isSelected
                        ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary'
                        : 'border-border/70 bg-card hover:bg-muted/50 hover:border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1.5">
                      <div
                        className={`h-8 w-8 rounded-xl flex items-center justify-center ${
                          isSelected ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </div>
                    <span className="font-bold text-xs text-foreground">{item.title}</span>
                    <span className="text-[11px] text-muted-foreground">{item.desc}</span>
                  </button>
                );
              })}
            </div>
            {errors.event_type && (
              <p className="text-xs text-destructive font-medium">{errors.event_type.message}</p>
            )}
          </div>

          {/* Location & Capacity in 2 columns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Location */}
            <div className="space-y-2">
              <Label htmlFor="location" className="text-xs font-bold text-foreground">
                O'tkazilish joyi (Manzil) <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <MapPin className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="location"
                  placeholder="IT Park, Toshkent yoki Online"
                  className="pl-10 h-11 rounded-xl text-sm"
                  {...register('location')}
                />
              </div>
              {/* Quick location chips */}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[
                  { label: 'IT Park Toshkent', icon: Building2 },
                  { label: 'Online (Zoom)', icon: Video },
                  { label: 'Inha Universiteti', icon: Building2 },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setValue('location', chip.label, { shouldValidate: true })}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-medium border border-border/70 bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                  >
                    <chip.icon className="h-2.5 w-2.5" />
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
              {errors.location && (
                <p className="text-xs text-destructive font-medium">{errors.location.message}</p>
              )}
            </div>

            {/* Capacity */}
            <div className="space-y-2">
              <Label htmlFor="capacity" className="text-xs font-bold text-foreground">
                Sig'im (Maksimal joylar soni) <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Users className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="capacity"
                  type="number"
                  min="1"
                  placeholder="50"
                  className="pl-10 h-11 rounded-xl text-sm font-semibold"
                  {...register('capacity')}
                />
              </div>
              {/* Quick capacity chips */}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[25, 50, 100, 200, 500].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setValue('capacity', num, { shouldValidate: true })}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-medium border border-border/70 bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                  >
                    {num} ta
                  </button>
                ))}
              </div>
              {errors.capacity && (
                <p className="text-xs text-destructive font-medium">{errors.capacity.message}</p>
              )}
            </div>
          </div>

          {/* Start and End Date & Time Picker */}
          <EventDateTimePicker
            startAt={watchStartAt}
            endAt={watchEndAt}
            onChange={(newStart, newEnd) => {
              setValue('start_at', newStart, { shouldValidate: true });
              setValue('end_at', newEnd, { shouldValidate: true });
            }}
            error={errors.start_at?.message || errors.end_at?.message}
          />

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="description" className="text-xs font-bold text-foreground">
                To'liq tavsif (Description) <span className="text-destructive">*</span>
              </Label>
              <span className={`text-[11px] font-medium ${
                watchDescription.length < 10 ? 'text-amber-500' : 'text-muted-foreground'
              }`}>
                {watchDescription.length} ta belgi {watchDescription.length < 10 && '(kamida 10 ta)'}
              </span>
            </div>
            <textarea
              id="description"
              rows={4}
              placeholder="Tadbir kimlar uchun mo'ljallangan, dastur rejasi va ishtirokchilar qanday foyda oladi? (Batafsil yozing)..."
              className="w-full p-3.5 rounded-2xl bg-background border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary shadow-xs leading-relaxed resize-y"
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-destructive font-medium">{errors.description.message}</p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saveMutation.isPending || isSubmitting}
              className="rounded-xl h-11"
            >
              Bekor qilish
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending || isSubmitting}
              className="rounded-xl h-11 px-7 font-bold shadow-md bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white gap-2"
            >
              {saveMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saqlanmoqda...</span>
                </>
              ) : (
                <span>{isEditing ? "O'zgarishlarni saqlash" : "Tadbirni e'lon qilish"}</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
