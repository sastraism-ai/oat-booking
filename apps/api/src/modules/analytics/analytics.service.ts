import { prisma } from "../../config/prisma";

export const getEventAnalytics = async (eventId: string) => {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) {
    return {
      summary: {
        eventId,
        title: "Event unavailable",
        totalSeats: 0,
        availableSeats: 0,
        remainingSeats: 0,
        bookedCount: 0,
        verifiedCount: 0,
        status: "CLOSED",
        bookingOpen: false,
        bookingStartsAt: null,
        maxActiveBookings: 100
      },
      bookingsByHour: [],
      capacityHistory: []
    };
  }

  const bookingCount = await prisma.booking.count({ where: { eventId } });
  const verifiedCount = await prisma.booking.count({
    where: { eventId, checkedInAt: { not: null } }
  });

  const bookingsByHour = await prisma.$queryRaw<{ bucket: Date; count: number }[]>`
    SELECT date_trunc('hour', "createdAt") as bucket, count(*)::int as count
    FROM "Booking"
    WHERE "eventId" = ${eventId}
    GROUP BY bucket
    ORDER BY bucket ASC
  `;

  const capacityHistory = await prisma.eventCapacityHistory.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" }
  });

  return {
    summary: {
      eventId: event.id,
      title: event.title,
      totalSeats: event.totalSeats,
      availableSeats: event.availableSeats,
      remainingSeats: event.availableSeats,
      bookedCount: bookingCount,
      verifiedCount,
      status: event.status,
      bookingOpen: event.bookingOpen,
      bookingStartsAt: event.bookingOpen ? event.bookingStartsAt.toISOString() : null,
      maxActiveBookings: event.maxActiveBookings
    },
    bookingsByHour: bookingsByHour.map((row) => ({
      bucket: row.bucket.toISOString(),
      count: row.count
    })),
    capacityHistory: capacityHistory.map((row) => ({
      createdAt: row.createdAt.toISOString(),
      delta: row.delta,
      reason: row.reason
    }))
  };
};
