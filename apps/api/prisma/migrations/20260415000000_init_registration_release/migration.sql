ALTER TABLE "User"
ADD COLUMN "registrationNumber" TEXT,
ADD COLUMN "attendeeName" TEXT,
ADD COLUMN "branch" TEXT,
ADD COLUMN "department" TEXT,
ADD COLUMN "year" TEXT,
ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "User"
SET "registrationNumber" = COALESCE(NULLIF(UPPER("phone"), ''), CONCAT('LEGACY-', SUBSTRING("id" FROM 1 FOR 8)))
WHERE "registrationNumber" IS NULL;

ALTER TABLE "User"
ALTER COLUMN "registrationNumber" SET NOT NULL;

DROP INDEX IF EXISTS "User_phone_key";
CREATE UNIQUE INDEX "User_registrationNumber_key" ON "User"("registrationNumber");

ALTER TABLE "User"
DROP COLUMN "phone";

ALTER TABLE "Event"
ADD COLUMN "bookingStartsAt" TIMESTAMP(3),
ADD COLUMN "maxActiveBookings" INTEGER NOT NULL DEFAULT 100;

UPDATE "Event"
SET "bookingStartsAt" = COALESCE("createdAt", CURRENT_TIMESTAMP)
WHERE "bookingStartsAt" IS NULL;

ALTER TABLE "Event"
ALTER COLUMN "bookingStartsAt" SET NOT NULL;

ALTER TABLE "Booking"
ADD COLUMN "checkedInAt" TIMESTAMP(3),
ADD COLUMN "checkedInByAgentId" TEXT,
ADD COLUMN "scanCount" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "Booking_registrationNumber_key" ON "Booking"("registrationNumber");

ALTER TABLE "BookingQrMetadata"
ADD COLUMN "scanToken" TEXT;

UPDATE "BookingQrMetadata"
SET "scanToken" = md5("bookingId")
WHERE "scanToken" IS NULL;

ALTER TABLE "BookingQrMetadata"
ALTER COLUMN "scanToken" SET NOT NULL;

CREATE UNIQUE INDEX "BookingQrMetadata_scanToken_key" ON "BookingQrMetadata"("scanToken");
