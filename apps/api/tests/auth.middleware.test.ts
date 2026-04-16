import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "../src/utils/errors";

const prisma = {
  authSession: {
    findUnique: vi.fn(),
    update: vi.fn()
  }
};

vi.mock("../src/config/prisma", () => ({ prisma }));
vi.mock("../src/utils/crypto", () => ({
  hashToken: vi.fn((value: string) => value)
}));

describe("authenticate middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects expired auth sessions", async () => {
    prisma.authSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: "user-1",
      role: "USER",
      revokedAt: null,
      expiresAt: new Date("2026-04-14T10:00:00.000Z"),
      forceLogoutAt: null
    });

    const { authenticate } = await import("../src/middleware/auth");
    const next = vi.fn();

    await authenticate(
      {
        cookies: { oat_session: "token" }
      } as any,
      {} as any,
      next
    );

    expect(prisma.authSession.update).toHaveBeenCalled();
    expect(next.mock.calls[0][0]).toBeInstanceOf(HttpError);
    expect(next.mock.calls[0][0].code).toBe("SESSION_EXPIRED");
  });

  it("rejects sessions whose booking window already forced logout", async () => {
    prisma.authSession.findUnique.mockResolvedValue({
      id: "session-1",
      userId: "user-1",
      role: "USER",
      revokedAt: null,
      expiresAt: new Date("2026-04-16T10:00:00.000Z"),
      forceLogoutAt: new Date("2026-04-14T10:00:00.000Z")
    });

    const { authenticate } = await import("../src/middleware/auth");
    const next = vi.fn();

    await authenticate(
      {
        cookies: { oat_session: "token" }
      } as any,
      {} as any,
      next
    );

    expect(next.mock.calls[0][0]).toBeInstanceOf(HttpError);
    expect(next.mock.calls[0][0].code).toBe("BOOKING_WINDOW_EXPIRED");
  });
});
