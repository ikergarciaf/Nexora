ALTER TABLE "Appointment"
  ADD COLUMN "reminderSentAt" TIMESTAMP(3),
  ADD COLUMN "reminderClaimedAt" TIMESTAMP(3);

CREATE INDEX "Appointment_reminderSentAt_startTime_idx"
  ON "Appointment"("reminderSentAt", "startTime");
