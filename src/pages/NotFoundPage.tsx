import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, Calendar, ArrowLeft, Search, Sparkles } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { usePageTitle } from '../hooks/usePageTitle';

export const NotFoundPage: React.FC = () => {
  usePageTitle('Sahifa topilmadi (404)');
  const navigate = useNavigate();

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 animate-fade-in-up">
      <div className="max-w-xl w-full text-center space-y-8 rounded-3xl border border-white/20 dark:border-white/10 bg-white/90 dark:bg-slate-900/85 backdrop-blur-xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
        {/* Ambient Glows */}
        <div className="absolute -top-20 -left-20 w-44 h-44 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-44 h-44 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        {/* 404 Badge & Visual */}
        <div className="space-y-4">
          <Badge variant="outline" className="text-primary border-primary/30 px-3 py-1 text-xs">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Xatolik kodi: 404
          </Badge>

          <h1 className="text-7xl sm:text-9xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-600 to-violet-500 select-none">
            404
          </h1>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            Afsuski, sahifa topilmadi
          </h2>

          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Siz qidirayotgan sahifa o'chirilgan, nomi o'zgargan yoki vaqtincha mavjud emas bo'lishi mumkin.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto h-11 px-5 rounded-2xl gap-2 text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Orqaga qaytish
          </Button>

          <Button
            asChild
            className="w-full sm:w-auto h-11 px-6 rounded-2xl gap-2 text-xs font-semibold shadow-lg shadow-primary/25"
          >
            <Link to="/">
              <Home className="w-4 h-4" />
              Bosh sahifaga
            </Link>
          </Button>

          <Button
            asChild
            variant="secondary"
            className="w-full sm:w-auto h-11 px-5 rounded-2xl gap-2 text-xs font-semibold"
          >
            <Link to="/events">
              <Calendar className="w-4 h-4" />
              Barcha tadbirlar
            </Link>
          </Button>
        </div>

        {/* Helpful links footer */}
        <div className="pt-6 border-t border-border/60 text-xs text-muted-foreground flex items-center justify-center gap-2">
          <Search className="w-3.5 h-3.5" />
          <span>Boshqa tadbir qidiryapsizmi?</span>
          <Link to="/events" className="text-primary font-semibold hover:underline">
            Katalogga o'ting
          </Link>
        </div>
      </div>
    </div>
  );
};
