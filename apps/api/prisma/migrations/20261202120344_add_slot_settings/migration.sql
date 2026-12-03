-- AlterTable
ALTER TABLE "Booking"
ADD COLUMN "bufferMin" INTEGER NOT NULL DEFAULT 0;
-- AlterTable
ALTER TABLE "Service"
ADD COLUMN "bufferMin" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "slotStepMin" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Service"
ADD CONSTRAINT "service_buffer_valid" CHECK (
        "bufferMin" BETWEEN 0 AND 120
    );
ALTER TABLE "Service"
ADD CONSTRAINT "service_slot_step_valid" CHECK (
        "slotStepMin" BETWEEN 5 AND 240
    );
ALTER TABLE "Booking"
ADD CONSTRAINT "booking_buffer_valid" CHECK (
        "bufferMin" BETWEEN 0 AND 120
    );