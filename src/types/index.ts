// Enums
export type Role = 'admin' | 'user';

export type EventType = 'seminar' | 'masterclass' | 'training';

export type EventStatus = 'open' | 'full' | 'closed' | 'cancelled' | 'completed';

export type RegistrationStatus = 'confirmed' | 'cancelled';

// Auth & User types
export interface User {
  id: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string;
  role: Role;
  telegram_chat_id: number | null;
  date_joined: string;
}

export interface UserUpdatePayload {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

export interface TokenRefreshResponse {
  access: string;
}

// Event types
export interface EventItem {
  id: number;
  title: string;
  description: string;
  event_type: EventType;
  location: string;
  start_at: string;
  end_at: string;
  capacity: number | null;
  status: EventStatus;
  created_at: string;
  updated_at: string;
  created_by: number | null;
  registered_count: number;
  available_seats: string;
  organizer_email: string;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  event_type: EventType;
  location: string;
  start_at: string;
  end_at: string;
  capacity?: number | null;
}

export type UpdateEventPayload = Partial<CreateEventPayload>;

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedEvents = PaginatedResponse<EventItem>;

export interface EventFilterParams {
  page?: number;
  search?: string;
  event_type?: EventType;
  status?: EventStatus;
  upcoming?: boolean;
  date_from?: string;
  date_to?: string;
  ordering?: string;
}

// Registration types
export interface MyRegistration {
  id: number;
  event: EventItem;
  status: RegistrationStatus;
  created_at: string;
  cancelled_at: string | null;
  reminder_sent: boolean;
}

export type PaginatedMyRegistrations = PaginatedResponse<MyRegistration>;

export interface ParticipantItem {
  id: number;
  registration_id?: number;
  user_id: number;
  email: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  phone_number: string;
  registered_at: string;
  status?: string;
  reminder_sent?: boolean;
}

export type ReminderStage = 'scheduled' | 'due_24h' | 'due_1h' | 'completed' | 'expired';

export interface EventReminderInfo {
  eventId: number;
  eventTitle: string;
  startAt: string;
  reminder24hDate: Date;
  reminder1hDate: Date;
  is24hDue: boolean;
  is1hDue: boolean;
  is24hSent: boolean;
  is1hSent: boolean;
  sentAt24h?: string;
  sentAt1h?: string;
  stage: ReminderStage;
  stageLabel: string;
  countdownText: string;
}

// Telegram types
export interface TelegramLinkResponse {
  token?: string;
  bot_url?: string;
  link?: string;
  message?: string;
}
