import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  User as UserIcon,
  LogOut,
  Shield,
  Send,
  Ticket,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from './ui/button';
import { ThemeToggle } from './ThemeToggle';
import { Badge } from './ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { cn } from '../lib/utils';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { label: 'Asosiy', path: '/' },
    { label: 'Tadbirlar', path: '/events' },
    { label: 'Saqlanganlar', path: '/favorites' },
    ...(isAuthenticated ? [{ label: 'Chiptalarim', path: '/my-tickets' }] : []),
    ...(isAdmin ? [{ label: 'Tashkilotchi', path: '/organizer' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-slate-950/85 backdrop-blur-xl transition-all shadow-xs">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center space-x-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white shadow-soft transition-transform group-hover:scale-105">
            <Calendar className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-primary-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
            Evently
          </span>
        </Link>

        {/* Center Navigation Links (Desktop) */}
        <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                cn(
                  'px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions & Auth */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <ThemeToggle />

          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center space-x-2 p-1 rounded-2xl hover:bg-muted/60 transition-all border border-border/70 focus:outline-none focus:ring-2 focus:ring-primary/20">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-primary-600 to-indigo-600 text-white text-xs font-bold shadow-sm">
                    {user.first_name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left text-xs pr-1.5">
                    <p className="font-semibold text-foreground leading-tight truncate max-w-[100px]">
                      {user.first_name || user.email.split('@')[0]}
                    </p>
                    <p className="text-[10px] text-muted-foreground capitalize">{user.role}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-2 rounded-2xl shadow-xl">
                <div className="px-3 py-2 text-xs">
                  <p className="font-semibold text-foreground truncate">{user.email}</p>
                  <Badge variant={isAdmin ? 'default' : 'secondary'} className="mt-1 text-[10px]">
                    {isAdmin ? 'Admin / Tashkilotchi' : 'Foydalanuvchi'}
                  </Badge>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                    <UserIcon className="h-4 w-4" />
                    <span>Profil</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/my-tickets" className="flex items-center gap-2 cursor-pointer">
                    <Ticket className="h-4 w-4" />
                    <span>Chiptalarim</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2 cursor-pointer text-indigo-500">
                    <Send className="h-4 w-4" />
                    <span>{user.telegram_chat_id ? "Telegram ulangan" : "Telegramni ulash"}</span>
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/organizer" className="flex items-center gap-2 cursor-pointer text-primary">
                      <Shield className="h-4 w-4" />
                      <span>Tashkilotchi paneli</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Chiqish</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" asChild className="rounded-xl">
                <Link to="/login">Kirish</Link>
              </Button>
              <Button size="sm" asChild className="rounded-xl">
                <Link to="/register">Ro'yxatdan o'tish</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
