import { ParticipantItem } from '../types';
import { formatDate } from './date';

/**
 * Normalizes backend response from /api/v1/events/{id}/participants/
 * Handles:
 * - { count: 1, result: [...] } (Django custom endpoint)
 * - { count: 1, results: [...] } (DRF paginated)
 * - { data: [...] }
 * - [...] (raw array)
 * 
 * Maps backend fields:
 * - registration_id -> id & registration_id
 * - full_name -> full_name, first_name, last_name
 */
export function normalizeParticipants(data: unknown): ParticipantItem[] {
  if (!data) return [];

  let rawList: any[] = [];
  if (Array.isArray(data)) {
    rawList = data;
  } else if (typeof data === 'object' && data !== null) {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.result)) {
      rawList = obj.result;
    } else if (Array.isArray(obj.results)) {
      rawList = obj.results;
    } else if (Array.isArray(obj.data)) {
      rawList = obj.data;
    }
  }

  return rawList.map((item: any, idx: number): ParticipantItem => {
    const regId = Number(item.registration_id ?? item.id ?? item.user_id ?? idx + 1);
    const rawFullName = (item.full_name || '').trim();
    
    let firstName = (item.first_name || '').trim();
    let lastName = (item.last_name || '').trim();

    if (!firstName && !lastName && rawFullName) {
      const parts = rawFullName.split(/\s+/);
      firstName = parts[0] || '';
      lastName = parts.slice(1).join(' ') || '';
    }

    const fullName =
      rawFullName ||
      `${firstName} ${lastName}`.trim() ||
      item.email ||
      `Qatnashuvchi #${regId}`;

    return {
      id: regId,
      registration_id: item.registration_id ?? (item.id !== undefined ? Number(item.id) : regId),
      user_id: item.user_id ? Number(item.user_id) : 0,
      email: item.email || '',
      first_name: firstName,
      last_name: lastName,
      full_name: fullName,
      phone_number: item.phone_number || '',
      registered_at: item.registered_at || item.created_at || '',
      status: item.status || 'confirmed',
      reminder_sent: Boolean(item.reminder_sent),
    };
  });
}

/**
 * Clean cell for CSV format (escape quotes and commas)
 */
function escapeCSV(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

/**
 * Exports participants list to UTF-8 CSV with BOM for full Excel/Sheets compatibility.
 */
export function exportParticipantsToCSV(
  participants: ParticipantItem[],
  eventTitle: string,
  options?: {
    checkedInIds?: Set<number>;
    filenamePrefix?: string;
  }
) {
  const includeCheckIn = Boolean(options?.checkedInIds);
  const checkedInIds = options?.checkedInIds || new Set<number>();

  const headers = [
    '#',
    "F.I.SH (To'liq ism)",
    'Ism',
    'Familiya',
    'Chipta ID',
    'User ID',
    'Email',
    'Telefon',
    "Ro'yxatdan o'tgan sana",
    'Holati',
    'Telegram Eslatmasi',
    ...(includeCheckIn ? ['Check-in (Kelganligi)'] : []),
  ];

  const rows = participants.map((p, idx) => {
    const isChecked = checkedInIds.has(p.id) || (p.registration_id && checkedInIds.has(p.registration_id));
    return [
      idx + 1,
      escapeCSV(p.full_name || `${p.first_name || ''} ${p.last_name || ''}`.trim()),
      escapeCSV(p.first_name || ''),
      escapeCSV(p.last_name || ''),
      escapeCSV(p.registration_id || p.id),
      escapeCSV(p.user_id || ''),
      escapeCSV(p.email || ''),
      escapeCSV(p.phone_number || ''),
      escapeCSV(p.registered_at ? formatDate(p.registered_at) : ''),
      escapeCSV(p.status === 'confirmed' ? 'Tasdiqlangan' : p.status || 'Faol'),
      escapeCSV(p.reminder_sent ? 'Yuborilgan' : 'Kutilmoqda / Avtomatik'),
      ...(includeCheckIn ? [escapeCSV(isChecked ? 'Kirdi (Kelgan)' : 'Kutilmoqda (Kelmadi)')] : []),
    ];
  });

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Microsoft Excel
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeTitle = eventTitle.replace(/[^a-zA-Z0-9_\u0400-\u04FF-]/g, '_').substring(0, 30) || 'tadbir';
  const prefix = options?.filenamePrefix || 'qatnashuvchilar';
  const today = new Date().toISOString().slice(0, 10);
  
  link.href = url;
  link.setAttribute('download', `${prefix}_${safeTitle}_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
