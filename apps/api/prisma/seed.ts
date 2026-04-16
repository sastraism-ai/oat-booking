import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const main = async () => {
  const existing = await prisma.event.findFirst();
  if (existing) {
    console.log("Seed skipped: events already exist");
    return;
  }

  await prisma.event.create({
    data: {
      title: "OAT Freshers Night",
      description: "Premium campus gala with limited entry passes.",
      date: "2026-04-20",
      time: "7:00 PM",
      venue: "Open Air Arena",
      bannerUrl: null,
      totalSeats: 300,
      availableSeats: 300,
      bookingStartsAt: new Date("2026-04-19T13:00:00.000Z"),
      maxActiveBookings: 100,
      status: "OPEN",
      bookingOpen: true
    }
  });

  console.log("Seed complete");
};

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
