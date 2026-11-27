import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Mail, Lock, User as UserIcon, Phone, Eye, EyeOff, ArrowRight, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { usePageTitle } from '../../hooks/usePageTitle';

const registerSchema = z
  .object({
    first_name: z.string().min(2, "Ism kamida 2 ta belgidan iborat bo'lishi kerak"),
    last_name: z.string().min(2, "Familiya kamida 2 ta belgidan iborat bo'lishi kerak"),
    phone_number: z
      .string()
      .min(9, "Telefon raqami kamida 9 ta belgidan iborat bo'lishi kerak")
      .regex(/^\+?[0-9\s-]+$/, "To'g'ri telefon raqami kiriting (masalan, +998901234567)"),
    email: z.string().email("To'g'ri elektron pochta manzil kiriting"),
    password: z.string().min(8, "Parol kamida 8 ta belgidan iborat bo'lishi kerak"),
    password_confirm: z.string().min(1, 'Parolni tasdiqlash shart'),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: 'Parollar mos kelmadi',
    path: ['password_confirm'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  usePageTitle("Ro'yxatdan o'tish", "Evently platformasida yangi akkaunt yarating va bepul qatnashing");
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      phone_number: '+998',
      email: '',
      password: '',
      password_confirm: '',
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setIsSubmitting(true);
    try {
      await registerUser(data);
      navigate('/login');
    } catch (err: unknown) {
      const errorResponse = err as {
        response?: { data?: Record<string, string[] | string> };
      };
      const responseData = errorResponse.response?.data;
      if (responseData && typeof responseData === 'object') {
        const firstKey = Object.keys(responseData)[0];
        const val = responseData[firstKey];
        const message = Array.isArray(val) ? val[0] : val;
        toast.error(`${firstKey}: ${message}`);
      } else {
        toast.error("Ro'yxatdan o'tishda xatolik yuz berdi.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg animate-fade-in-up">
        <div className="relative">
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-44 w-44 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

          <Card className="border border-border/80 shadow-2xl glass-card rounded-3xl overflow-hidden">
            <CardHeader className="text-center space-y-2 pb-6 pt-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white shadow-glow mb-2">
                <UserPlus className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Yangi hisob yaratish
              </CardTitle>
              <CardDescription className="text-sm sm:text-base text-muted-foreground">
                Evently platformasida ro'yxatdan o'ting va tadbirlarga qatnashing
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6 px-6 sm:px-8 pb-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Ism va Familiya */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">Ism</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="first_name"
                        placeholder="Aziz"
                        className="pl-10"
                        disabled={isSubmitting}
                        {...register('first_name')}
                      />
                    </div>
                    {errors.first_name && (
                      <p className="text-xs text-destructive font-medium">{errors.first_name.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="last_name">Familiya</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="last_name"
                        placeholder="Karimov"
                        className="pl-10"
                        disabled={isSubmitting}
                        {...register('last_name')}
                      />
                    </div>
                    {errors.last_name && (
                      <p className="text-xs text-destructive font-medium">{errors.last_name.message}</p>
                    )}
                  </div>
                </div>

                {/* Telefon va Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone_number">Telefon raqam</Label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone_number"
                        placeholder="+998901234567"
                        className="pl-10"
                        disabled={isSubmitting}
                        {...register('phone_number')}
                      />
                    </div>
                    {errors.phone_number && (
                      <p className="text-xs text-destructive font-medium">{errors.phone_number.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Elektron pochta</Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="aziz@example.com"
                        className="pl-10"
                        disabled={isSubmitting}
                        {...register('email')}
                      />
                    </div>
                    {errors.email && (
                      <p className="text-xs text-destructive font-medium">{errors.email.message}</p>
                    )}
                  </div>
                </div>

                {/* Parol va Tasdiqlash */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="password">Parol</Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="pl-10 pr-10"
                        disabled={isSubmitting}
                        {...register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground"
                        tabIndex={-1}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-xs text-destructive font-medium">{errors.password.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password_confirm">Parolni tasdiqlash</Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password_confirm"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        className="pl-10"
                        disabled={isSubmitting}
                        {...register('password_confirm')}
                      />
                    </div>
                    {errors.password_confirm && (
                      <p className="text-xs text-destructive font-medium">{errors.password_confirm.message}</p>
                    )}
                  </div>
                </div>

                {/* Submit button */}
                <Button
                  type="submit"
                  className="w-full h-12 text-base font-semibold shadow-soft hover:shadow-glow mt-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Ro'yxatdan o'tilmoqda...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <span>Ro'yxatdan o'tish</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  )}
                </Button>
              </form>

              {/* Link to Login */}
              <div className="text-center text-sm text-muted-foreground pt-2">
                Allaqachon hisobingiz bormi?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-primary hover:text-primary-600 transition-colors underline underline-offset-4"
                >
                  Tizimga kirish
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
