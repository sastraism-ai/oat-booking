export type Role = "USER" | "AGENT" | "ADMIN";

export type EventStatus = "DRAFT" | "OPEN" | "CLOSED" | "SOLD_OUT";

export interface EventSummary {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  bannerUrl: string | null;
  totalSeats: number;
  availableSeats: number;
  status: EventStatus;
  bookingOpen: boolean;
  bookingStartsAt: string | null;
  maxActiveBookings: number;
}

export interface BookingDetails {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  attendeeName: string;
  registrationNumber: string;
  branch: string;
  department: string;
  year: string;
  bookingTimestamp: string;
  qrData: string;
  checkedInAt: string | null;
  scanCount: number;
}

export interface QueueStatus {
  status: "WAITING" | "ADMITTED" | "EXPIRED" | "NOT_IN_QUEUE";
  position: number | null;
  ahead: number | null;
  admittedAt: string | null;
  bookingExpiresAt: string | null;
  event: EventSummary | null;
  activeBookingSlots: number;
  maxActiveBookings: number;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  meta: Record<string, unknown> | null;
  createdAt: string;
}

export interface AgentBookingSummary {
  id: string;
  eventId: string;
  attendeeName: string;
  registrationNumber: string;
  branch: string;
  department: string;
  year: string;
  bookingTimestamp: string;
  checkedInAt: string | null;
  scanCount: number;
}
