import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, AdminRoute, GuestRoute } from './components/auth/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

// Code-splitting lazy loaded pages
const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const EventsPage = lazy(() => import('./pages/EventsPage').then((m) => ({ default: m.EventsPage })));
const EventDetailPage = lazy(() => import('./pages/EventDetailPage').then((m) => ({ default: m.EventDetailPage })));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage })));
const MyTicketsPage = lazy(() => import('./pages/MyTicketsPage').then((m) => ({ default: m.MyTicketsPage })));
const LoginPage = lazy(() => import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const OrganizerPage = lazy(() => import('./pages/organizer/OrganizerPage').then((m) => ({ default: m.OrganizerPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes cache
      gcTime: 1000 * 60 * 20,    // 20 minutes garbage collection
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageFallbackLoading() {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
      <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center animate-pulse">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
      <p className="text-xs text-muted-foreground font-medium animate-pulse">
        Sahifa yuklanmoqda...
      </p>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <div className="relative min-h-screen text-foreground flex flex-col selection:bg-primary/20 selection:text-primary">
              {/* GLOBAL PERSISTENT BACKGROUND (New York Central Park va Binolari - 100% Tiniq va Aniq) */}
              <div className="fixed inset-0 -z-10 pointer-events-none select-none overflow-hidden">
                {/* Background Image: Hardware-accelerated smooth background */}
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-100 opacity-100 saturate-[1.12] contrast-[1.05] brightness-[1.0] dark:opacity-85 dark:brightness-[0.7] transform-gpu will-change-transform"
                  style={{
                    backgroundImage: `url('https://images.unsplash.com/photo-1546436836-07a91091f160?auto=format&fit=crop&w=1920&q=75')`,
                    backgroundPosition: 'center 40%',
                  }}
                />

                {/* Hech qanday oqartirmasdan tabiiy tiniqlikni saqlovchi nozik vinyetka */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/5 via-transparent to-black/10 dark:hidden" />

                {/* Dark Mode Overlay */}
                <div className="hidden dark:block absolute inset-0 bg-gradient-to-tr from-slate-950/85 via-indigo-950/65 to-slate-950/85" />
              </div>

              {/* Desktop Navbar */}
              <Navbar />

              {/* Main routed content with Suspense */}
              <main className="flex-1 pb-16 sm:pb-0">
                <Suspense fallback={<PageFallbackLoading />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/events" element={<EventsPage />} />
                    <Route path="/events/:id" element={<EventDetailPage />} />
                    <Route path="/favorites" element={<FavoritesPage />} />
                    <Route
                      path="/my-tickets"
                      element={
                        <ProtectedRoute>
                          <MyTicketsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/login"
                      element={
                        <GuestRoute>
                          <LoginPage />
                        </GuestRoute>
                      }
                    />
                    <Route
                      path="/register"
                      element={
                        <GuestRoute>
                          <RegisterPage />
                        </GuestRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <ProfilePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/organizer"
                      element={
                        <AdminRoute>
                          <OrganizerPage />
                        </AdminRoute>
                      }
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Routes>
                </Suspense>
              </main>

              {/* Footer */}
              <Footer />

              {/* Mobile Bottom Navigation */}
              <MobileBottomNav />
            </div>

            {/* Toast notifications */}
            <Toaster richColors position="top-right" />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
