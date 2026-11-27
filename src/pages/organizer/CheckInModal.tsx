import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  UserCheck,
  RotateCcw,
  Clock,
  Sparkles,
  Camera,
  CameraOff,
  SwitchCamera,
  Upload,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { eventsApi } from '../../api/events';
import { EventItem, ParticipantItem } from '../../types';
import { formatDate } from '../../lib/date';
import { normalizeParticipants, exportParticipantsToCSV } from '../../lib/participants';
import {
  getEventCheckedInIds,
  saveEventCheckedInIds,
  clearEventAttendance,
  isAttendeeCheckedIn,
} from '../../lib/attendance';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: EventItem | null;
}

interface VerificationResult {
  status: 'success' | 'warning' | 'error';
  message: string;
  participant?: ParticipantItem;
  scannedAt: Date;
}

export const CheckInModal: React.FC<CheckInModalProps> = ({
  isOpen,
  onClose,
  event,
}) => {
  const [ticketInput, setTicketInput] = useState('');
  const [lastResult, setLastResult] = useState<VerificationResult | null>(null);
  
  // Load initial checked-in IDs from localStorage so refreshes persist state
  const [checkedInIds, setCheckedInIds] = useState<Set<number>>(() => {
    return event?.id ? getEventCheckedInIds(event.id) : new Set();
  });

  // Keep in sync when modal opens or event changes
  useEffect(() => {
    if (event?.id) {
      setCheckedInIds(getEventCheckedInIds(event.id));
    }
  }, [event?.id, isOpen]);

  // Camera State
  const [isScanning, setIsScanning] = useState(false);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user'); // Default to front camera for laptop webcam!
  
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastScannedTextRef = useRef<string>('');
  const lastScannedTimeRef = useRef<number>(0);

  // Stop camera when modal closes or unmounts
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Fetch available cameras when modal opens
  useEffect(() => {
    if (isOpen) {
      Html5Qrcode.getCameras()
        .then((devices) => {
          if (devices && devices.length > 0) {
            setCameras(devices);
            if (!selectedCameraId) {
              setSelectedCameraId(devices[0].id);
            }
          }
        })
        .catch((err) => {
          console.warn("Kamera ro'yxatini olishda ogohlantirish:", err);
        });
    } else {
      stopCamera();
    }
  }, [isOpen]);

  // Fetch participants for this event
  const {
    data: participantsData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['event-participants', event?.id],
    queryFn: () => (event ? eventsApi.getEventParticipants(event.id) : []),
    enabled: isOpen && Boolean(event?.id),
  });

  // Normalize participants list from backend response
  const participants: ParticipantItem[] = useMemo(() => {
    return normalizeParticipants(participantsData);
  }, [participantsData]);

  const stopCamera = async () => {
    try {
      if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
        await html5QrCodeRef.current.stop();
      }
      if (html5QrCodeRef.current) {
        await html5QrCodeRef.current.clear();
        html5QrCodeRef.current = null;
      }
    } catch {
      // Ignore cleanup error
    } finally {
      setIsScanning(false);
    }
  };

  // Play a soft sound on successful scan
  const playScanBeep = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // 880Hz
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch {
      // Audio not supported or blocked
    }
  };

  // Start camera scanner
  const startCamera = async (deviceId?: string, facing: 'user' | 'environment' = cameraFacing) => {
    await stopCamera();

    setIsScanning(true);
    // Allow DOM element to mount
    setTimeout(async () => {
      const viewportEl = document.getElementById('qr-camera-viewport');
      if (!viewportEl) {
        setIsScanning(false);
        return;
      }

      try {
        const qrCodeScanner = new Html5Qrcode('qr-camera-viewport');
        html5QrCodeRef.current = qrCodeScanner;

        // Configuration: prefer specific deviceId, otherwise facingMode
        const cameraConfig = deviceId ? deviceId : { facingMode: facing };

        await qrCodeScanner.start(
          cameraConfig,
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
            aspectRatio: 1.0,
          },
          (decodedText) => {
            onQrCodeDetected(decodedText);
          },
          () => {}
        );
      } catch (err: any) {
        console.warn('Kameraga ulanish xatosi:', err);

        // Fallback: If deviceId or environment failed, try user front webcam
        if (facing === 'environment') {
          try {
            const fallbackScanner = new Html5Qrcode('qr-camera-viewport');
            html5QrCodeRef.current = fallbackScanner;
            await fallbackScanner.start(
              { facingMode: 'user' },
              { fps: 10, qrbox: { width: 220, height: 220 } },
              (decodedText) => onQrCodeDetected(decodedText),
              () => {}
            );
            setCameraFacing('user');
            return;
          } catch {
            // Both failed
          }
        }

        let msg = "Kameraga ulanish imkoni bo'lmadi.";
        if (err?.name === 'NotAllowedError') {
          msg = "Brauzeringizda kameraga ruxsat berilmagan. Kamera ruxsatini yoqing.";
        } else if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') {
          msg = "Ushbu kamera topilmadi yoki qo'llab-quvvatlanmaydi. Boshqa kamerani tanlang.";
        }
        toast.error(msg);
        setIsScanning(false);
      }
    }, 150);
  };

  // Toggle live camera
  const toggleCameraScanner = () => {
    if (isScanning) {
      stopCamera();
    } else {
      startCamera(selectedCameraId, cameraFacing);
    }
  };

  // Switch camera (front / back)
  const handleSwitchFacing = () => {
    const nextFacing = cameraFacing === 'user' ? 'environment' : 'user';
    setCameraFacing(nextFacing);
    if (isScanning) {
      startCamera(undefined, nextFacing);
    }
  };

  // Switch specific camera device
  const handleSelectCameraDevice = (deviceId: string) => {
    setSelectedCameraId(deviceId);
    if (isScanning) {
      startCamera(deviceId);
    }
  };

  // Handle scanned QR code with anti-spam debounce
  const onQrCodeDetected = (decodedText: string) => {
    const now = Date.now();
    if (
      decodedText === lastScannedTextRef.current &&
      now - lastScannedTimeRef.current < 2500
    ) {
      return;
    }
    lastScannedTextRef.current = decodedText;
    lastScannedTimeRef.current = now;

    playScanBeep();
    handleVerify(decodedText);
  };

  // Handle Image File Upload Scan
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const scanner = new Html5Qrcode('qr-hidden-scanner');
      const decodedText = await scanner.scanFile(file, false);
      playScanBeep();
      handleVerify(decodedText);
      scanner.clear();
    } catch {
      toast.error("Rasm ichidan QR-kod topilmadi. Sifatliroq yoki to'g'ri rasmni tanlang.");
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Handle Verify logic
  const handleVerify = (inputString?: string) => {
    const rawInput = (inputString ?? ticketInput).trim();
    if (!rawInput) {
      toast.error("Iltimos, chipta ID, email yoki QR-kod matnini kiriting");
      return;
    }

    let parsedId: number | null = null;
    let parsedEventId: number | null = null;
    let parsedEmail = '';

    // Check if input is JSON (from QR code)
    if (rawInput.startsWith('{') && rawInput.endsWith('}')) {
      try {
        const parsed = JSON.parse(rawInput);
        parsedId = parsed.reg_id ? Number(parsed.reg_id) : parsed.id ? Number(parsed.id) : null;
        parsedEventId = parsed.event_id ? Number(parsed.event_id) : null;
        parsedEmail = (parsed.email || '').toLowerCase();
      } catch {
        // Not valid JSON, continue with string search
      }
    } else {
      // Check if user entered "#123" or "123"
      const cleanNumber = rawInput.replace('#', '').trim();
      if (!isNaN(Number(cleanNumber)) && cleanNumber.length > 0) {
        parsedId = Number(cleanNumber);
      } else if (rawInput.includes('@')) {
        parsedEmail = rawInput.toLowerCase();
      }
    }

    // If QR contains event_id, check if it matches current event
    if (parsedEventId && event && parsedEventId !== event.id) {
      const result: VerificationResult = {
        status: 'error',
        message: `Chipta boshqa tadbirga tegishli! (Tadbir ID: #${parsedEventId}, Hozirgi tadbir: #${event.id})`,
        scannedAt: new Date(),
      };
      setLastResult(result);
      toast.error(result.message);
      return;
    }

    const cleanNumStr = rawInput.replace('#', '').trim();

    // Find participant in the event's attendee list
    const found = participants.find((p) => {
      if (parsedId && (p.id === parsedId || p.registration_id === parsedId || p.user_id === parsedId)) {
        return true;
      }
      if (parsedEmail && p.email.toLowerCase() === parsedEmail) {
        return true;
      }
      if (
        cleanNumStr &&
        (String(p.id) === cleanNumStr ||
          String(p.registration_id) === cleanNumStr ||
          String(p.user_id) === cleanNumStr)
      ) {
        return true;
      }
      if (
        rawInput.length > 2 &&
        (p.email.toLowerCase().includes(rawInput.toLowerCase()) ||
          p.full_name?.toLowerCase().includes(rawInput.toLowerCase()) ||
          p.first_name?.toLowerCase().includes(rawInput.toLowerCase()) ||
          p.last_name?.toLowerCase().includes(rawInput.toLowerCase()) ||
          p.phone_number?.includes(rawInput))
      ) {
        return true;
      }
      return false;
    });

    if (!found) {
      const result: VerificationResult = {
        status: 'error',
        message: `Chipta yoki qatnashuvchi topilmadi! "${rawInput}" ushbu tadbir ro'yxatida mavjud emas.`,
        scannedAt: new Date(),
      };
      setLastResult(result);
      toast.error("Chipta topilmadi!");
      return;
    }

    // Check if participant is already checked in
    const isAlreadyCheckedIn = isAttendeeCheckedIn(found, checkedInIds);

    // Check status
    if (found.status === 'cancelled') {
      const result: VerificationResult = {
        status: 'warning',
        message: `Ushbu ariza bekor qilingan! Qatnashuvchi tadbirdan chiqqan.`,
        participant: found,
        scannedAt: new Date(),
      };
      setLastResult(result);
      toast.warning(result.message);
      return;
    }

    // Mark as checked in and persist to localStorage
    setCheckedInIds((prev) => {
      const next = new Set(prev);
      next.add(found.id);
      if (found.registration_id) next.add(found.registration_id);
      if (event?.id) {
        saveEventCheckedInIds(event.id, next);
      }
      return next;
    });

    const displayName = found.full_name || `${found.first_name || ''} ${found.last_name || ''}`.trim() || found.email;

    const result: VerificationResult = {
      status: 'success',
      message: isAlreadyCheckedIn
        ? `Diqqat: Ushbu qatnashuvchi avvalroq kiritilgan! (${displayName})`
        : `Muvaffaqiyatli tekshirildi! Qatnashuvchi zalga kiritildi.`,
      participant: found,
      scannedAt: new Date(),
    };
    setLastResult(result);
    if (isAlreadyCheckedIn) {
      toast.info(result.message);
    } else {
      toast.success(`✅ Tasdiqlandi: ${displayName}`);
    }
    setTicketInput('');
  };

  const handleManualCheckIn = (participant: ParticipantItem) => {
    setCheckedInIds((prev) => {
      const next = new Set(prev);
      next.add(participant.id);
      if (participant.registration_id) next.add(participant.registration_id);
      if (event?.id) {
        saveEventCheckedInIds(event.id, next);
      }
      return next;
    });

    const displayName = participant.full_name || `${participant.first_name || ''} ${participant.last_name || ''}`.trim() || participant.email;

    setLastResult({
      status: 'success',
      message: `Muvaffaqiyatli tasdiqlandi: ${displayName}`,
      participant,
      scannedAt: new Date(),
    });
    toast.success(`✅ ${displayName} davomatga kiritildi`);
  };

  const handleRemoveCheckIn = (participant: ParticipantItem) => {
    setCheckedInIds((prev) => {
      const next = new Set(prev);
      next.delete(participant.id);
      if (participant.registration_id) next.delete(participant.registration_id);
      if (event?.id) {
        saveEventCheckedInIds(event.id, next);
      }
      return next;
    });

    const displayName = participant.full_name || `${participant.first_name || ''} ${participant.last_name || ''}`.trim() || participant.email;
    toast.info(`ℹ️ ${displayName} zaldan chiqarildi`);
  };

  const handleClearAllAttendance = () => {
    if (!event?.id) return;
    if (window.confirm("Rostdan ham ushbu tadbirning barcha check-in (zalda) davomatini tozalab, nolga tushirmoqchimisiz?")) {
      clearEventAttendance(event.id);
      setCheckedInIds(new Set());
      setLastResult(null);
      toast.success("Barcha davomat tozalandi");
    }
  };

  // Export Check-in attendance to CSV
  const handleExportAttendance = () => {
    if (participants.length === 0) {
      toast.info("Eksport qilish uchun qatnashuvchilar yo'q");
      return;
    }
    exportParticipantsToCSV(participants, event?.title || 'tadbir', {
      checkedInIds,
      filenamePrefix: 'davomat_check_in',
    });
    toast.success("Davomat ro'yxati CSV faylga yuklandi!");
  };

  const totalAttendees = participants.length;
  // Calculate unique attendees checked in
  const checkedInCount = participants.filter((p) => isAttendeeCheckedIn(p, checkedInIds)).length;
  const remainingCount = Math.max(0, totalAttendees - checkedInCount);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-card/95 backdrop-blur-2xl border-border shadow-2xl rounded-3xl">
        {/* Hidden File Scanner Container */}
        <div id="qr-hidden-scanner" className="hidden" />

        {/* Header */}
        <DialogHeader className="p-6 pb-4 border-b border-border/50 bg-gradient-to-r from-emerald-500/10 via-primary/5 to-transparent">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  Chiptalarni Tekshirish (Check-in)
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                  Tadbir: <span className="font-semibold text-foreground">{event?.title}</span>
                </DialogDescription>
              </div>
            </div>

            {/* Attendance CSV Export & Reset Actions */}
            <div className="flex items-center gap-2">
              {checkedInIds.size > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAllAttendance}
                  title="Ushbu tadbir davomatini tozalash"
                  className="gap-1.5 rounded-xl text-xs h-8 px-2.5 shrink-0 text-muted-foreground hover:text-destructive hover:border-destructive/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tozalash</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportAttendance}
                disabled={participants.length === 0}
                className="gap-1.5 rounded-xl text-xs h-8 px-3 shrink-0 hover:border-emerald-500 hover:text-emerald-600"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
                <span>Davomat CSV</span>
              </Button>
            </div>
          </div>

          {/* Quick Counter Stats */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-2 border-t border-border/40">
            <div className="p-2.5 rounded-xl bg-muted/40 text-center">
              <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                Jami Ro'yxat
              </span>
              <span className="text-lg font-black text-foreground">{totalAttendees}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-center">
              <span className="text-[10px] uppercase font-semibold text-emerald-600 dark:text-emerald-400 block">
                Kirdi (Checked-in)
              </span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                {checkedInCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-primary/10 text-center">
              <span className="text-[10px] uppercase font-semibold text-primary block">
                Kutilmoqda
              </span>
              <span className="text-lg font-black text-primary">{remainingCount}</span>
            </div>
          </div>
        </DialogHeader>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Scanner & Manual Input Box */}
          <div className="p-4 rounded-2xl border border-primary/20 bg-primary/5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                Chiptani skanerlash yoki tekshirish:
              </label>

              <div className="flex items-center gap-1.5">
                {/* Switch camera mode button (Front / Back) */}
                {isScanning && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSwitchFacing}
                    title="Kamerani almashtirish (Oldingi / Orqa)"
                    className="rounded-xl text-xs h-8 px-2.5 gap-1"
                  >
                    <SwitchCamera className="w-3.5 h-3.5" />
                    <span>{cameraFacing === 'user' ? 'Oldingi' : 'Orqa'}</span>
                  </Button>
                )}

                {/* Upload QR Image Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  title="Rasmdan QR-kodni aniqlash"
                  className="rounded-xl text-xs h-8 px-2.5 gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Rasmdan</span>
                </Button>

                {/* Camera Toggle Button */}
                <Button
                  type="button"
                  variant={isScanning ? 'destructive' : 'default'}
                  size="sm"
                  onClick={toggleCameraScanner}
                  className="rounded-xl text-xs h-8 gap-1.5 shadow-xs"
                >
                  {isScanning ? (
                    <>
                      <CameraOff className="w-3.5 h-3.5" />
                      <span>Kamerani yopish</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5" />
                      <span>📷 Kamera orqali skanerlash</span>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Live Camera Viewport */}
            {isScanning && (
              <div className="p-3 bg-black/90 rounded-2xl border border-primary/30 flex flex-col items-center justify-center space-y-2 animate-fade-in">
                {/* Camera device picker if multiple devices exist */}
                {cameras.length > 1 && (
                  <div className="w-full flex items-center justify-between text-xs text-white/80 pb-2 border-b border-white/10">
                    <span>Kamerani tanlang:</span>
                    <select
                      value={selectedCameraId}
                      onChange={(e) => handleSelectCameraDevice(e.target.value)}
                      className="bg-black/60 border border-white/20 text-white rounded-lg px-2 py-1 text-xs"
                    >
                      {cameras.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label || `Kamera ${c.id.substring(0, 8)}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div
                  id="qr-camera-viewport"
                  className="w-full max-w-sm rounded-xl overflow-hidden bg-black aspect-square flex items-center justify-center"
                />
                <p className="text-[11px] text-white/70 text-center">
                  💡 QR-kodni kamerasiga to'g'rilang. Noutbuk yoki smartfon oldingi/orqa kamerasi qo'llab-quvvatlanadi.
                </p>
              </div>
            )}

            {/* Manual Ticket Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerify();
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value)}
                  placeholder="Chipta ID (#12), ism, email yoki QR matni..."
                  className="pl-9 h-11 bg-background/80 rounded-xl text-xs sm:text-sm"
                  autoFocus={!isScanning}
                />
              </div>
              <Button type="submit" className="h-11 px-5 font-semibold rounded-xl">
                Tekshirish
              </Button>
            </form>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              💡 Maslahat: Kompyuterning oldingi veb-kamerasidan skaner qilishingiz, QR-kod rasmini yuklashingiz yoki qatnashuvchining ism/email/chipta raqami orqali tekshirishingiz mumkin.
            </p>
          </div>

          {/* Verification Result Card */}
          {lastResult && (
            <div
              className={`p-4 rounded-2xl border transition-all animate-fade-in-up ${
                lastResult.status === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200'
                  : lastResult.status === 'warning'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:text-amber-200'
                  : 'border-destructive/30 bg-destructive/10 text-destructive'
              }`}
            >
              <div className="flex items-start gap-3">
                {lastResult.status === 'success' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : lastResult.status === 'warning' ? (
                  <AlertTriangle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-6 h-6 text-destructive shrink-0 mt-0.5" />
                )}

                <div className="flex-1 space-y-1">
                  <h4 className="font-bold text-sm">{lastResult.message}</h4>

                  {lastResult.participant && (
                    <div className="mt-2 text-xs space-y-1 text-foreground/80 bg-background/60 p-3 rounded-xl border border-border/40">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">
                          {lastResult.participant.full_name ||
                            `${lastResult.participant.first_name || ''} ${lastResult.participant.last_name || ''}`.trim() ||
                            lastResult.participant.email}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          Chipta ID: #{lastResult.participant.registration_id || lastResult.participant.id}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground text-[11px]">
                        Email: {lastResult.participant.email} | Tel:{' '}
                        {lastResult.participant.phone_number || "Ko'rsatilmagan"}
                      </div>
                      <div className="text-muted-foreground text-[11px] flex items-center gap-1 pt-1">
                        <Clock className="w-3 h-3" />
                        Ro'yxatdan o'tgan: {formatDate(lastResult.participant.registered_at)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick Attendee List for manual check-in */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-primary" />
                Qatnashuvchilar ro'yxati ({participants.length})
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                className="h-7 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Yangilash
              </Button>
            </div>

            {isLoading ? (
              <div className="text-center py-6 text-sm text-muted-foreground">
                Qatnashuvchilar ro'yxati yuklanmoqda...
              </div>
            ) : participants.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground border border-dashed rounded-xl">
                Hozircha hech kim ro'yxatdan o'tmagan
              </div>
            ) : (
              <div className="divide-y divide-border/40 border border-border/40 rounded-2xl overflow-hidden bg-background/50 max-h-56 overflow-y-auto">
                {participants.map((p) => {
                  const isCheckedIn = isAttendeeCheckedIn(p, checkedInIds);

                  const displayName =
                    p.full_name ||
                    (p.first_name || p.last_name
                      ? `${p.first_name || ''} ${p.last_name || ''}`.trim()
                      : p.email);

                  return (
                    <div
                      key={p.id}
                      className={`p-3 flex items-center justify-between text-xs transition-colors hover:bg-muted/40 ${
                        isCheckedIn ? 'bg-emerald-500/5' : ''
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{displayName}</span>
                          <span className="text-[10px] text-muted-foreground">
                            #{p.registration_id || p.id}
                          </span>
                          {isCheckedIn && (
                            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] py-0 px-1.5 font-medium">
                              Kirdi
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {p.email} {p.phone_number ? `• ${p.phone_number}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isCheckedIn ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-lg">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Zalda
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Zaldan chiqarish"
                              className="h-7 px-2 text-[11px] text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleRemoveCheckIn(p)}
                            >
                              Chiqarish
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs border-primary/30 hover:bg-primary/10 hover:text-primary"
                            onClick={() => handleManualCheckIn(p)}
                          >
                            Kirdi deb belgilash
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border/50 bg-muted/20 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Yopish
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
