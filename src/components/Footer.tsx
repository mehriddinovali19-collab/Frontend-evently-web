import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Send, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'myeventlyBot';

  return (
    <footer className="border-t border-border/80 bg-muted/20 py-10 pb-20 sm:pb-10 transition-colors">
      <div className="container mx-auto px-4 sm:px-8 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="flex items-center space-x-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white shadow-soft">
                <Calendar className="h-4 w-4" />
              </div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                Evently
              </span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              IT, biznes va kasbiy rivojlanish bo'yicha O'zbekistondagi eng yaxshi tadbirlar,
              master-klasslar va treninglar platformasi.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Bo'limlar</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  Bosh sahifa
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-primary transition-colors">
                  Barcha tadbirlar
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="hover:text-primary transition-colors">
                  Saqlanganlar
                </Link>
              </li>
              <li>
                <Link to="/my-tickets" className="hover:text-primary transition-colors">
                  Mening chiptalarim
                </Link>
              </li>
            </ul>
          </div>

          {/* Telegram Bot */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">Telegram Bot</h4>
            <p className="text-xs text-muted-foreground">
              Tadbirlarga yoziling va Telegram botimiz orqali eslatmalar oling:
            </p>
            <a
              href={`https://t.me/${botUsername}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-semibold shadow-soft hover:opacity-95 transition-all"
            >
              <Send className="h-3.5 w-3.5" />
              <span>@{botUsername}</span>
            </a>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
          <p>© 2026 Evently. Barcha huquqlar himoyalangan.</p>
          <p className="flex items-center gap-1">
            IT Park hamkorligida <Heart className="h-3 w-3 text-destructive fill-destructive" /> bilan yaratilgan
          </p>
        </div>
      </div>
    </footer>
  );
};
