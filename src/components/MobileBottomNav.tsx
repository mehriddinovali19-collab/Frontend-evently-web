import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Calendar, Bookmark, Ticket, User, Shield } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';

export const MobileBottomNav: React.FC = () => {
  const { isAuthenticated, isAdmin } = useAuth();

  const links = [
    { label: 'Asosiy', path: '/', icon: Home },
    { label: 'Tadbirlar', path: '/events', icon: Calendar },
    ...(isAdmin
      ? [{ label: 'Admin', path: '/organizer', icon: Shield }]
      : [{ label: 'Saqlanganlar', path: '/favorites', icon: Bookmark }]),
    {
      label: 'Chiptalarim',
      path: isAuthenticated ? '/my-tickets' : '/login',
      icon: Ticket,
    },
    {
      label: 'Profil',
      path: isAuthenticated ? '/profile' : '/login',
      icon: User,
    },
  ];

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border/80 bg-background/95 backdrop-blur-md py-1.5 px-3">
      <div className="flex items-center justify-around">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.label}
              to={link.path}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-medium transition-colors',
                  isActive
                    ? 'text-primary font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              <Icon className="h-5 w-5 mb-0.5" />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
