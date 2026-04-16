import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  event: {
    findUnique: vi.fn()
  },
  queueEntry: {
    create: vi.fn()
  },
  bookingSession: {
    updateMany: vi.fn()
  }
};

const multi = {
  zAdd: vi.fn(),
  set: vi.fn(),
  exec: vi.fn(),
  zRem: vi.fn(),
  del: vi.fn()
};

const redis = {
  get: vi.fn(),
  set: vi.fn(),
  multi: vi.fn(),
  zRangeByScore: vi.fn(),
  zRemRangeByScore: vi.fn(),
  zCard: vi.fn(),
  hGetAll: vi.fn(),
  zRank: vi.fn()
};

vi.mock("../src/config/prisma", () => ({ prisma }));
vi.mock("../src/config/redis", () => ({ redis }));
vi.mock("nanoid", () => ({ nanoid: vi.fn(() => "QUEUE_TOKEN") }));

describe("queue service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    multi.zAdd.mockReturnValue(multi);
    multi.set.mockReturnValue(multi);
    multi.exec.mockResolvedValue([]);
    multi.zRem.mockReturnValue(multi);
    multi.del.mockReturnValue(multi);
    redis.multi.mockReturnValue(multi);
    redis.zRangeByScore.mockResolvedValue([]);
    redis.zCard.mockResolvedValue(0);
    prisma.bookingSession.updateMany.mockResolvedValue({ count: 0 });
  });

  it("joins the queue and creates a waiting entry", async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: "event-1",
      status: "OPEN",
      bookingOpen: true,
      availableSeats: 50,
      maxActiveBookings: 100
    });
    redis.get.mockResolvedValueOnce(null);

    const { joinQueue } = await import("../src/modules/queue/queue.service");
    const result = await joinQueue("user-1", "event-1", "session-1");

    expect(result.token).toBe("QUEUE_TOKEN");
    expect(prisma.queueEntry.create).toHaveBeenCalledWith({
      data: {
        userId: "user-1",
        eventId: "event-1",
        status: "WAITING"
      }
    });
    expect(multi.zAdd).toHaveBeenCalled();
    expect(multi.set).toHaveBeenCalled();
  });

  it("returns waiting queue status with position and active slot capacity", async () => {
    prisma.event.findUnique.mockResolvedValue({
      id: "event-1",
      title: "Freshers Night",
      description: "Campus release",
      date: "2026-04-19",
      time: "18:30",
      venue: "OAT",
      bannerUrl: null,
      totalSeats: 300,
      availableSeats: 300,
      status: "OPEN",
      bookingOpen: true,
      bookingStartsAt: new Date("2026-04-19T13:00:00.000Z"),
      maxActiveBookings: 100,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    redis.get.mockResolvedValue(null);
    redis.zRank.mockResolvedValue(1);

    const { getQueueStatus } = await import("../src/modules/queue/queue.service");
    const result = await getQueueStatus("user-1", "event-1");

    expect(result.status).toBe("WAITING");
    expect(result.position).toBe(2);
    expect(result.ahead).toBe(1);
    expect(result.maxActiveBookings).toBe(100);
    expect(result.event?.bookingStartsAt).toBe("2026-04-19T13:00:00.000Z");
  });
});
