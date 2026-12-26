import type {
  GiftMethod,
  ModerationStatus,
  PlanCategory,
  Relation,
  RsvpStatus,
  Side,
} from './generated/enums.js';

/** Request bodies. Dates are ISO strings. The API's DTO classes implement these. */

export interface OkResponse {
  ok: true;
  pending?: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  email: string;
}

/** Sign-in methods the admin login page offers */
export interface AuthMethodsResponse {
  google: boolean;
}

export interface RsvpItemInput {
  eventId: string;
  status: RsvpStatus;
  attendingCount: number;
  message?: string;
}

export interface RsvpRequest {
  responses: RsvpItemInput[];
}

export interface GuestbookRequest {
  authorName: string;
  message: string;
  invitationCode?: string;
}

/** Multipart fields sent along with the check-in photo (`file`). */
export interface CheckinRequest {
  authorName: string;
  message?: string;
}

export interface WeddingInfoInput {
  brideName: string;
  groomName: string;
  brideParents?: string;
  groomParents?: string;
  /** Only needed the first time; afterwards the day is set via `ScheduleInput`. */
  weddingDate?: string;
  story?: string;
  coverPhotoKey?: string;
  /** Blocks split by a blank line; each block's first line is the question. */
  guestInfo?: string | null;
}

/** Event time relative to the wedding day (see `schedule.ts`). */
export interface EventTimingInput {
  dayOffset: number;
  startTime: string;
  endTime?: string | null;
}

export interface EventInput extends EventTimingInput {
  name: string;
  side: Side;
  venueName: string;
  address: string;
  mapUrl?: string | null;
  sortOrder?: number;
}

/** Where an event happens. `mapUrl` is optional: the address is enough. */
export interface EventVenueInput {
  venueName: string;
  address: string;
  mapUrl?: string | null;
}

/** The wedding day plus every event's time and venue, saved together. */
export interface ScheduleInput {
  /** `YYYY-MM-DD`, Vietnam calendar day. */
  weddingDate: string;
  events: (EventTimingInput & Partial<EventVenueInput> & { id: string })[];
}

export interface TableInput {
  name: string;
  capacity?: number;
}

export interface GuestInput {
  name: string;
  isChild?: boolean;
  dietaryNote?: string;
}

export interface InvitationInput {
  name: string;
  side: Side;
  relation?: Relation;
  maxGuests?: number;
  groupName?: string | null;
  phone?: string | null;
  note?: string | null;
  showGift?: boolean;
  guests?: GuestInput[];
  eventIds?: string[];
}

export interface InvitationEventInput {
  status?: RsvpStatus;
  attendingCount?: number;
  tableId?: string | null;
}

export interface ModerationInput {
  status: ModerationStatus;
}

export interface AlbumInput {
  title: string;
  isGuest?: boolean;
  sortOrder?: number;
}

export interface UpdatePhotoInput {
  status?: ModerationStatus;
  albumId?: string | null;
  caption?: string;
}

export interface GiftInput {
  giverName: string;
  method: GiftMethod;
  amount?: number;
  description?: string | null;
  /** Family that received it. */
  side?: Side | null;
  invitationId?: string | null;
  eventId?: string | null;
  receivedAt?: string;
}

/** A guest asks for a payOS QR to send a gift to one family. */
export interface GiftPaymentInput {
  side: Side;
  /** VND */
  amount: number;
  giverName: string;
  message?: string;
  invitationCode?: string;
}

/** Save a family's payOS keys. Blank keys keep the stored ones. */
export interface PayosConfigInput {
  clientId: string;
  apiKey?: string;
  checksumKey?: string;
  enabled: boolean;
}

export interface PayosWebhookInput {
  /** Public URL payOS should call, e.g. https://api.example.com/payos/webhook/GROOM */
  url: string;
}

// ---------- planning ----------

export interface BudgetInput {
  /** Total budget in VND; null clears it. */
  budget: number | null;
}

export interface ExpenseInput {
  category: PlanCategory;
  name: string;
  vendor?: string | null;
  /** Expected cost, VND. */
  estimated?: number;
  side?: Side;
  dueDate?: string | null;
  note?: string | null;
}

export interface PaymentInput {
  amount: number;
  paidAt?: string;
  note?: string;
}

export interface TaskInput {
  title: string;
  category?: PlanCategory;
  dueDate?: string | null;
  assignee?: Side | null;
  note?: string | null;
  expenseId?: string | null;
  /** Mark done (sets doneAt) or not done (clears it). */
  done?: boolean;
}
