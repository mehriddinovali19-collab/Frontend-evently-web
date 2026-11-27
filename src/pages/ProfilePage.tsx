import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  User as UserIcon,
  Mail,
  Phone,
  Shield,
  Send,
  Calendar,
  Save,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  RotateCcw,
  BellRing,
  Clock,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { telegramApi } from '../api/telegram';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import { formatDate } from '../lib/date';
import { toast } from 'sonner';
import { usePageTitle } from '../hooks/usePageTitle';

const profileSchema = z.object({
  first_name: z.string().min(2, "Ism kamida 2 ta belgidan iborat bo'lishi kerak"),
  last_name: z.string().min(2, "Familiya kamida 2 ta belgidan iborat bo'lishi kerak"),
  phone_number: z.string().min(9, "Telefon raqam kamida 9 ta belgidan iborat bo'lishi kerak"),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export const ProfilePage: React.FC = () => {
  usePageTitle('Mening profilim', "Shaxsiy ma'lumotlar va Telegram bildirishnomalarini boshqarish");
  const { user, updateProfile, refreshProfile } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLinkingTelegram, setIsLinkingTelegram] = useState(false);
  const [isRefreshingTelegram, setIsRefreshingTelegram] = useState(false);
  const [telegramDirectLink, setTelegramDirectLink] = useState<string | null>(null);

  const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'myeventlyBot';
  const isTelegramLinked = Boolean(user?.telegram_chat_id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      phone_number: user?.phone_number || '',
    },
  });

  // Keep form synchronized when user profile loads asynchronously
  useEffect(() => {
    if (user) {
      reset({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone_number: user.phone_number || '',
      });
    }
  }, [user, reset]);

  const onUpdate = async (data: ProfileFormValues) => {
    setIsUpdating(true);
    try {
      await updateProfile(data);
    } catch {
      toast.error('Profilni yangilashda xatolik yuz berdi.');
    } finally {
      setIsUpdating(false);
    }
  };

  // Telegram link trigger
  const handleLinkTelegram = async () => {
    setIsLinkingTelegram(true);
    setTelegramDirectLink(null);
    try {
      const link = await telegramApi.getTelegramLink();
      setTelegramDirectLink(link);
      toast.info("Telegram bot ochilmoqda. Iltimos, botda /start tugmasini bosing!");
      const win = window.open(link, '_blank');
      if (!win) {
        window.location.href = link;
      }
    } catch {
      toast.error("Telegram ulanish havolasini olishda xatolik yuz berdi.");
    } finally {
      setIsLinkingTelegram(false);
    }
  };

  // Foydalanuvchi Telegramdan qaytganida profilni avtomatik yangilash
  useEffect(() => {
    const handleFocus = () => {
      refreshProfile().catch(() => {});
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshProfile]);

  // Refresh profile to verify Telegram link status
  const handleRefreshTelegramStatus = async () => {
    setIsRefreshingTelegram(true);
    try {
      await refreshProfile();
      toast.success("Profil va Telegram holati yangilandi!");
    } catch {
      toast.error("Holatni yangilashda xatolik yuz berdi.");
    } finally {
      setIsRefreshingTelegram(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-8 max-w-5xl space-y-8 animate-fade-in-up">
      {/* 1. Profile Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-r from-primary-600/15 via-indigo-600/10 to-transparent p-6 sm:p-8 shadow-soft backdrop-blur-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white font-extrabold text-2xl sm:text-3xl shadow-glow shrink-0">
              {user?.first_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.email}
                </h1>
                <Badge variant={user?.role === 'admin' ? 'default' : 'secondary'} className="capitalize">
                  {user?.role === 'admin' ? 'Tashkilotchi (Admin)' : 'Ishtirokchi'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                <Mail className="h-3.5 w-3.5" /> {user?.email}
              </p>
            </div>
          </div>

          <div className="text-xs text-muted-foreground flex items-center gap-1 bg-card/80 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-border shadow-xs">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <span>A'zolik sanasi: {user?.date_joined ? formatDate(user.date_joined) : "Noma'lum"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left col (7 cols): Personal Info Edit Form */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="border border-border/80 shadow-md">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg sm:text-xl">Shaxsiy ma'lumotlar</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Ismingiz va telefon raqamingizni tahrirlashingiz mumkin.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onUpdate)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">Ism</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input id="first_name" className="pl-10 h-11 rounded-xl" {...register('first_name')} />
                    </div>
                    {errors.first_name && (
                      <p className="text-xs text-destructive">{errors.first_name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="last_name">Familiya</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input id="last_name" className="pl-10 h-11 rounded-xl" {...register('last_name')} />
                    </div>
                    {errors.last_name && (
                      <p className="text-xs text-destructive">{errors.last_name.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone_number">Telefon raqam</Label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                    <Input id="phone_number" className="pl-10 h-11 rounded-xl" {...register('phone_number')} />
                  </div>
                  {errors.phone_number && (
                    <p className="text-xs text-destructive">{errors.phone_number.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Elektron pochta (O'zgartirib bo'lmaydi)</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      value={user?.email || ''}
                      readOnly
                      disabled
                      className="pl-10 h-11 rounded-xl opacity-70 cursor-not-allowed bg-muted/40"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={!isDirty || isUpdating}
                  className="gap-2 h-11 px-6 font-semibold rounded-xl"
                >
                  {isUpdating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isUpdating ? 'Saqlanmoqda...' : "O'zgarishlarni saqlash"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Account Details & Role */}
          <Card className="border border-border/80 shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" /> Xavfsizlik & Hisob Holati
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground">
              <div className="flex justify-between py-1.5 border-b border-border/60">
                <span>Hisob roli:</span>
                <span className="font-semibold text-foreground uppercase">{user?.role}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/60">
                <span>Foydalanuvchi ID:</span>
                <span className="font-mono text-foreground font-semibold">#{user?.id}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Autentifikatsiya:</span>
                <span className="text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> JWT Xavfsiz seans
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right col (5 cols): Telegram Bot Integration (Phase 5) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Main Telegram Status Card */}
          <Card className="border border-border/80 shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-9 w-9 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center">
                    <Send className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base font-bold">
                    Telegram Integratsiyasi
                  </CardTitle>
                </div>

                <Badge
                  variant={isTelegramLinked ? 'success' : 'warning'}
                  className="py-0.5 px-2.5 text-xs font-semibold"
                >
                  {isTelegramLinked ? "Bog'langan" : "Bog'lanmagan"}
                </Badge>
              </div>
              <CardDescription className="text-xs pt-1">
                Eslatmalar va QR chiptalarni Telegram botingizga qabul qiling.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {isTelegramLinked ? (
                /* Connected State */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs sm:text-sm">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Telegram hisobingiz muvaffaqiyatli ulangan!</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Siz barcha ro'yxatdan o'tgan tadbirlaringiz bo'yicha shaxsiy xabarnomalarni bot orqali olasiz.
                    </p>
                    <div className="pt-1 flex items-center justify-between text-xs font-mono text-foreground/80 bg-background/50 p-2 rounded-xl">
                      <span>Telegram Chat ID:</span>
                      <strong className="text-primary">{user?.telegram_chat_id}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      asChild
                      className="flex-1 rounded-xl text-xs h-10 gap-1.5"
                    >
                      <a
                        href={`https://t.me/${botUsername}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Send className="h-3.5 w-3.5 text-blue-500" />
                        <span>Botni ochish</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRefreshTelegramStatus}
                      disabled={isRefreshingTelegram}
                      className="rounded-xl text-xs h-10 px-3"
                      title="Holatni yangilash"
                    >
                      <RotateCcw
                        className={isRefreshingTelegram ? "h-4 w-4 animate-spin text-primary" : "h-4 w-4"}
                      />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleLinkTelegram}
                    disabled={isLinkingTelegram}
                    className="w-full text-[11px] text-muted-foreground hover:text-foreground h-7"
                  >
                    Boshqa Telegram akkauntga ulash yoki yangilash
                  </Button>
                </div>
              ) : (
                /* Unconnected State */
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>Hisobingiz hali Telegram botga ulanmagan</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Eslatmalar va QR chiptalarni bot orqali qabul qilish uchun quyidagi tugmani bosib, Telegram botimizga bir martalik havola orqali kiring.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Button
                      type="button"
                      onClick={handleLinkTelegram}
                      disabled={isLinkingTelegram}
                      className="w-full rounded-2xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold h-11 text-xs gap-2 shadow-md"
                    >
                      {isLinkingTelegram ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Yangi havola tayyorlanmoqda...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Telegramni ulash (Yangi havola olish)</span>
                        </>
                      )}
                    </Button>

                    {telegramDirectLink && (
                      <div className="p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/20 space-y-2 animate-fade-in">
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5" /> Yangi bir martalik havola tayyor:
                        </p>
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          asChild
                          className="w-full rounded-xl text-xs h-10 gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs"
                        >
                          <a href={telegramDirectLink} target="_blank" rel="noopener noreferrer">
                            <Send className="h-3.5 w-3.5" />
                            <span>Telegram Botda ochish va Start bosish</span>
                            <ExternalLink className="h-3 w-3 ml-1 opacity-70" />
                          </a>
                        </Button>
                      </div>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRefreshTelegramStatus}
                      disabled={isRefreshingTelegram}
                      className="w-full rounded-xl text-xs h-9 gap-1.5"
                    >
                      <RotateCcw
                        className={isRefreshingTelegram ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
                      />
                      <span>Botda /start bosgach, bu yerni yangilang</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Step by step connection instructions */}
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/70 space-y-2.5 text-xs">
                <h4 className="font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Qanday ulanadi?
                </h4>
                <ol className="space-y-1.5 text-muted-foreground list-decimal list-inside leading-relaxed text-[11px]">
                  <li>"Telegramni ulash" tugmasini bosing.</li>
                  <li>Telegram dasturingizda <strong>@{botUsername}</strong> ochiladi.</li>
                  <li>Botda <strong>/start</strong> tugmasini bosing.</li>
                  <li>Bu sahifaga qaytib "Yangilash" tugmasi orqali tasdiqlang.</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          {/* Automatic Reminders Information Banner */}
          <Card className="border border-border/80 shadow-md">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <BellRing className="h-4 w-4 text-indigo-500" />
                Avtomatik Eslatmalar Xizmati
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-muted-foreground">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border border-border/60">
                <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground font-semibold block text-[11px]">
                    24 soat oldin (1 kun):
                  </strong>
                  <span>Tadbir nomi, sanasi va manzili ko'rsatilgan birinchi eslatma.</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border border-border/60">
                <Clock className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground font-semibold block text-[11px]">
                    1 soat oldin:
                  </strong>
                  <span>Tezkor lokatsiya xaritasi va kirish uchun QR-chiptangiz yuboriladi.</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
