import React from 'react';
import { Presentation, Sparkles, GraduationCap } from 'lucide-react';
import { EventType } from '../../types';
import { cn } from '../../lib/utils';

interface EventCoverProps {
  type: EventType;
  title?: string;
  className?: string;
  showBadge?: boolean;
}

export const EventCover: React.FC<EventCoverProps> = ({
  type,
  title,
  className,
  showBadge = false,
}) => {
  // Styling according to rule C:
  // seminar = violet/indigo
  // masterclass = pink/purple
  // training = blue/cyan
  const config = {
    seminar: {
      gradient: 'from-violet-600 via-indigo-600 to-indigo-900',
      glow: 'bg-violet-400/20',
      icon: Presentation,
      label: 'Seminar',
      badgeBg: 'bg-violet-500/20 text-violet-200 border-violet-400/30',
    },
    masterclass: {
      gradient: 'from-fuchsia-600 via-pink-600 to-purple-800',
      glow: 'bg-pink-400/20',
      icon: Sparkles,
      label: 'Master-klass',
      badgeBg: 'bg-pink-500/20 text-pink-200 border-pink-400/30',
    },
    training: {
      gradient: 'from-cyan-600 via-blue-600 to-indigo-800',
      glow: 'bg-cyan-400/20',
      icon: GraduationCap,
      label: 'Trening',
      badgeBg: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/30',
    },
  }[type] || {
    gradient: 'from-primary-600 to-indigo-700',
    glow: 'bg-primary/20',
    icon: Sparkles,
    label: 'Tadbir',
    badgeBg: 'bg-white/20 text-white border-white/30',
  };

  const Icon = config.icon;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-br flex flex-col justify-between p-5 text-white select-none transition-transform duration-300',
        config.gradient,
        className
      )}
    >
      {/* Decorative ambient background glows */}
      <div
        className={cn(
          'absolute -right-8 -bottom-8 h-32 w-32 rounded-full blur-2xl pointer-events-none',
          config.glow
        )}
      />
      <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />

      {/* Top row: Type badge or icon */}
      <div className="relative z-10 flex items-center justify-between">
        {showBadge ? (
          <span
            className={cn(
              'px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md border',
              config.badgeBg
            )}
          >
            {config.label}
          </span>
        ) : (
          <div className="h-8 w-8 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center">
            <Icon className="h-4 w-4 text-white" />
          </div>
        )}
        <div className="h-8 w-8 rounded-full bg-black/10 backdrop-blur-sm flex items-center justify-center opacity-70">
          <Icon className="h-4 w-4 text-white/80" />
        </div>
      </div>

      {/* Bottom row: Optional title watermarking or graphic element */}
      <div className="relative z-10 mt-6">
        {title ? (
          <h4 className="text-lg font-bold leading-snug line-clamp-2 drop-shadow-sm text-white">
            {title}
          </h4>
        ) : (
          <div className="flex items-center gap-2 text-white/80 text-xs font-medium">
            <Icon className="h-3.5 w-3.5" />
            <span>Evently • {config.label}</span>
          </div>
        )}
      </div>
    </div>
  );
};
