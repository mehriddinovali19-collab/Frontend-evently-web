import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Calendar,
  MapPin,
  Ticket,
  User,
  ShieldCheck,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';
import { MyRegistration } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import { formatDate } from '../../lib/date';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';

interface QrTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  registration: MyRegistration | null;
}

export const QrTicketModal: React.FC<QrTicketModalProps> = ({
  isOpen,
  onClose,
  registration,
}) => {
  const { user } = useAuth();
  const ticketRef = useRef<HTMLDivElement>(null);

  if (!registration) return null;

  const event = registration.event;
  const isCancelled = registration.status === 'cancelled';
  const attendeeName =
    user?.first_name || user?.last_name
      ? `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
      : user?.email || "Noma'lum qatnashuvchi";

  // Payload encoded into the QR Code
  const qrData = JSON.stringify({
    reg_id: registration.id,
    event_id: event.id,
    event_title: event.title,
    attendee: attendeeName,
    email: user?.email,
    start_at: event.start_at,
    status: registration.status,
    verified_by: 'Evently Official System',
  });

  const handleShareTicket = () => {
    const text = `🎟 Mening Evently chiptam: #${registration.id}\nTadbir: ${event.title}\nSana: ${formatDate(event.start_at)}\nJoy: ${event.location}`;
    if (navigator.share) {
      navigator.share({
        title: `Chipta #${registration.id} - ${event.title}`,
        text,
        url: window.location.origin + `/events/${event.id}`,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success("Chipta ma'lumotlari nusxalandi!");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-0 overflow-hidden bg-card/95 border-border/80 shadow-2xl rounded-3xl backdrop-blur-xl">
        <DialogHeader className="p-6 pb-2 text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Ticket className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-foreground">
                  Elektron Chipta
                </DialogTitle>
                <p className="text-xs text-muted-foreground">
                  Chipta raqami: #TKT-{registration.id.toString().padStart(5, '0')}
                </p>
              </div>
            </div>

            <Badge
              variant={isCancelled ? 'destructive' : 'success'}
              className="py-1 px-3 text-xs"
            >
              {isCancelled ? 'Bekor qilingan' : 'Tasdiqlangan'}
            </Badge>
          </div>
        </DialogHeader>

        {/* Ticket Body Card */}
        <div ref={ticketRef} className="px-6 py-4 space-y-5">
          {/* Event Header Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/15 via-indigo-600/10 to-transparent border border-primary/20 space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              {event.event_type}
            </span>
            <h3 className="text-base font-extrabold text-foreground leading-snug">
              {event.title}
            </h3>
          </div>

          {/* QR Code Presentation Box */}
          <div className="relative flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-slate-900 border border-border shadow-inner text-center space-y-3">
            <div className="p-3 bg-white rounded-2xl shadow-md border border-slate-200">
              <QRCodeSVG
                value={qrData}
                size={180}
                level="H"
                includeMargin={true}
                fgColor={isCancelled ? '#94a3b8' : '#0f172a'}
                bgColor="#ffffff"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Haqiqiy raqamli chipta</span>
              </div>
              <p className="text-[11px] text-muted-foreground max-w-xs">
                Tadbirga kirishda nazoratchiga ushbu QR kodni ko'rsating.
              </p>
            </div>

            {/* Perforated ticket edge design */}
            <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-card border-r border-border" />
            <div className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-card border-l border-border" />
          </div>

          {/* Attendee & Schedule Meta */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <User className="h-3 w-3 text-primary" /> Qatnashuvchi:
              </span>
              <p className="font-bold text-foreground truncate">{attendeeName}</p>
            </div>

            <div className="p-3 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3 text-primary" /> Sana:
              </span>
              <p className="font-bold text-foreground truncate">
                {formatDate(event.start_at)}
              </p>
            </div>

            <div className="col-span-2 p-3 rounded-xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3 text-primary" /> Manzil:
              </span>
              <p className="font-semibold text-foreground truncate">
                {event.location}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 pt-2 bg-muted/20 border-t border-border/60 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShareTicket}
            className="gap-2 rounded-xl text-xs h-9"
          >
            <Share2 className="h-3.5 w-3.5" />
            Ulashish
          </Button>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs h-9 px-6"
          >
            Yopish
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
