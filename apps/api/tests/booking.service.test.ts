import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../src/utils/errors";

const fixedNow = new Date("2026-04-15T10:00:00.000Z");

const prisma = {
  user: {
    findUnique: vi.fn(),
    update: vi.fn()
  },
  booking: {
    findUnique: vi.fn(),
    update: vi.fn()
  },
  bookingQrMetadata: {
    findUnique: vi.fn()
  },
  auditLog: {
    create: vi.fn()
  },
  $transaction: vi.fn()
};

const redis = {
  get: vi.fn(),
  hGetAll: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  zRem: vi.fn()
};

vi.mock("../src/config/prisma", () => ({ prisma }));
vi.mock("../src/config/redis", () => ({ redis }));
vi.mock("qrcode", () => ({
  default: {
    toDataURL: vi.fn(async () => "data:image/png;base64,test")
  }
}));
vi.mock("../src/utils/time", () => ({
  now: () => fixedNow,
  addSeconds: (date: Date, seconds: number) => new Date(date.getTime() + seconds * 1000)
}));

describe("booking service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redis.get.mockResolvedValue("booking-session-1");
    redis.hGetAll.mockResolvedValue({ expiresAt: new Date("2026-04-15T10:00:45.000Z").toISOString() });
    redis.set.mockResolvedValue("OK");
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      registrationNumber: "22BCE0001"
    });
  });

  it("blocks duplicate bookings for an already used registration number", async () => {
    prisma.$transaction.mockImplementation(async (callback: any) =>
      callback({
        event: {
          findUnique: vi.fn().mockResolvedValue({
            id: "event-1",
            status: "OPEN",
            bookingOpen: true,
            availableSeats: 40,
            bookingStartsAt: new Date("2026-04-15T09:00:00.000Z")
          })
        },
        booking: {
          findFirst: vi.fn().mockResolvedValue({ id: "existing-booking" })
        }
      })
    );

    const { submitBooking } = await import("../src/modules/booking/booking.service");

    await expect(
      submitBooking("user-1", "event-1", {
        attendeeName: "User One",
        registrationNumber: "22bce0001",
        branch: "CSE",
        department: "Engineering",
        year: "3"
      })
    ).rejects.toMatchObject<HttpError>({
      code: "REGISTRATION_ALREADY_BOOKED",
      status: 409
    });
  });

  it("verifies a QR payload and flags repeated scans", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: "BOOK123",
      attendeeName: "User One",
      registrationNumber: "22BCE0001",
      checkedInAt: null,
      checkedInByAgentId: null,
      scanCount: 0,
      event: { title: "Freshers Night" },
      qr: { scanToken: "SCAN123", qrData: "{\"bookingId\":\"BOOK123\"}" }
    });
    prisma.booking.update.mockResolvedValue({
      checkedInAt: fixedNow,
      scanCount: 1
    });

    const { verifyBookingQr } = await import("../src/modules/booking/booking.service");
    const result = await verifyBookingQr(
      "agent-1",
      JSON.stringify({ bookingId: "BOOK123", scanToken: "SCAN123" })
    );

    expect(result.valid).toBe(true);
    expect(result.alreadyCheckedIn).toBe(false);
    expect(result.scanCount).toBe(1);
    expect(prisma.auditLog.create).toHaveBeenCalled();
  });

  it("rejects QR scans with a mismatched token", async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: "BOOK123",
      attendeeName: "User One",
      registrationNumber: "22BCE0001",
      checkedInAt: null,
      checkedInByAgentId: null,
      scanCount: 0,
      event: { title: "Freshers Night" },
      qr: { scanToken: "REAL-TOKEN", qrData: "{\"bookingId\":\"BOOK123\"}" }
    });

    const { verifyBookingQr } = await import("../src/modules/booking/booking.service");

    await expect(
      verifyBookingQr("agent-1", JSON.stringify({ bookingId: "BOOK123", scanToken: "FAKE-TOKEN" }))
    ).rejects.toMatchObject<HttpError>({
      code: "INVALID_QR",
      status: 400
    });
  });
});
