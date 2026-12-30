ALTER TABLE "Appointment"
ADD COLUMN "privacyNoticeAcceptedAt" TIMESTAMP(3),
ADD COLUMN "privacyNoticeVersion" TEXT;

UPDATE "Tenant"
SET "publicBookingEnabled" = false
WHERE "publicBookingEnabled" = true;
