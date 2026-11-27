import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogIn } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container mx-auto p-8 space-y-4 max-w-3xl">
        <Skeleton className="h-12 w-3/4 rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isAdmin, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="container mx-auto p-8 space-y-4 max-w-3xl">
        <Skeleton className="h-12 w-1/2 rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-lg text-center animate-fade-in-up">
        <div className="p-8 rounded-3xl border border-destructive/20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl space-y-5 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-destructive/10 text-destructive flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <Badge variant="outline" className="border-destructive/30 text-destructive">
              Ruxsat cheklangan
            </Badge>
            <h2 className="text-2xl font-black text-foreground">Admin Huquqi Talab Qilinadi</h2>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Tashkilotchi (Admin) boshqaruv paneliga kirish uchun hisobingizda{' '}
              <code className="text-primary font-semibold font-mono">role === 'admin'</code> bo'lishi
              talab etiladi.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/40 text-left text-xs space-y-1.5 border border-border/40">
            <div className="text-muted-foreground text-[11px]">Hozirgi foydalanuvchi:</div>
            <div className="font-semibold text-foreground">{user?.email}</div>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] text-muted-foreground">Joriy rol:</span>
              <Badge variant="secondary" className="text-[10px]">
                {user?.role || 'user'}
              </Badge>
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground leading-relaxed">
            💡 <strong>Sinov uchun eslatma:</strong> Backend Django admin panelida (yoki superuser)
            orqali hisobingizga admin roli berilishi kerak.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button asChild variant="outline" className="gap-2">
              <Link to="/">
                <ArrowLeft className="w-4 h-4" />
                Bosh sahifaga qaytish
              </Link>
            </Button>
            <Button asChild className="gap-2">
              <Link to="/login">
                <LogIn className="w-4 h-4" />
                Boshqa hisob bilan kirish
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export const GuestRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="container mx-auto p-8 space-y-4 max-w-md">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
