import React, { useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { usePageTitle } from '../../hooks/usePageTitle';

const loginSchema = z.object({
  email: z.string().email("To'g'ri email manzil kiriting"),
  password: z.string().min(1, 'Parol kiritilishi shart'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  usePageTitle('Tizimga kirish', 'Evently hisobingizga kiring');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      await login(data);
      const redirectParam = searchParams.get('redirect');
      const destination =
        redirectParam ||
        (location.state as { from?: { pathname: string } })?.from?.pathname ||
        '/';
      navigate(destination, { replace: true });
    } catch (err: unknown) {
      const errorResponse = err as { response?: { data?: { detail?: string; non_field_errors?: string[] } } };
      const detail =
        errorResponse.response?.data?.detail ||
        errorResponse.response?.data?.non_field_errors?.[0] ||
        "Email yoki parol noto'g'ri.";
      toast.error(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick fill helper for testing
  const fillCredentials = (email: string, pass: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', pass, { shouldValidate: true });
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md animate-fade-in-up">
        {/* Glow backdrop decorative effect */}
        <div className="relative">
          <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

          <Card className="border border-border/80 shadow-2xl glass-card rounded-3xl overflow-hidden">
            <CardHeader className="text-center space-y-2 pb-6 pt-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white shadow-glow mb-2">
                <Sparkles className="h-7 w-7" />
              </div>
              <CardTitle className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Xush kelibsiz
              </CardTitle>
              <CardDescription className="text-sm sm:text-base text-muted-foreground">
                Tizimga kirish uchun hisob ma'lumotlaringizni kiriting
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6 px-6 sm:px-8 pb-8">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {/* Email Input */}
                <div className="space-y-2">
                  <Label htmlFor="email">Elektron pochta</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="nomingiz@example.com"
                      className="pl-10"
                      disabled={isSubmitting}
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-destructive font-medium">{errors.email.message}</p>
                  )}
                </div>

                {/* Password Input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Parol</Label>
                  </div>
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
                      className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-destructive font-medium">{errors.password.message}</p>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full h-12 text-base font-semibold shadow-soft hover:shadow-glow mt-2"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Kirilmoqda...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <span>Kirish</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  )}
                </Button>
              </form>

              {/* Quick Fill Test Accounts */}
              <div className="pt-4 border-t border-border/60">
                <p className="text-xs text-muted-foreground text-center mb-3">
                  Tezkor test hisoblari (bosing va avtomatik to'ldiriladi):
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => fillCredentials('user@example.com', 'StrongPass123!')}
                    className="p-2.5 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted text-left transition-all hover:border-primary/40 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold block text-foreground">Foydalanuvchi</span>
                      <span className="text-muted-foreground text-[10px]">user@example.com</span>
                    </div>
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary opacity-60" />
                  </button>

                  <button
                    type="button"
                    onClick={() => fillCredentials('admin@example.com', 'AdminPass123!')}
                    className="p-2.5 rounded-xl border border-border/80 bg-muted/40 hover:bg-muted text-left transition-all hover:border-primary/40 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold block text-foreground">Admin</span>
                      <span className="text-muted-foreground text-[10px]">admin@example.com</span>
                    </div>
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary opacity-60" />
                  </button>
                </div>
              </div>

              {/* Switch to Register */}
              <div className="text-center text-sm text-muted-foreground">
                Hisobingiz yo'qmi?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-primary hover:text-primary-600 transition-colors underline underline-offset-4"
                >
                  Ro'yxatdan o'tish
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
