CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Booking"
ADD CONSTRAINT booking_time_valid CHECK ("endsAt" > "startsAt"),
    ADD CONSTRAINT booking_no_overlap EXCLUDE USING gist (
        "providerId" WITH =,
        tstzrange("startsAt", "endsAt", '[)') WITH &&
    )
WHERE (status IN ('PENDING', 'CONFIRMED'));
ALTER TABLE "Service"
ADD CONSTRAINT service_duration_positive CHECK ("durationMin" > 0),
    ADD CONSTRAINT service_price_non_negative CHECK ("priceCents" >= 0);
ALTER TABLE "WorkingHours"
ADD CONSTRAINT working_hours_valid CHECK (
        weekday BETWEEN 1 AND 7
        AND "startMin" >= 0
        AND "endMin" <= 1440
        AND "endMin" > "startMin"
    );
ALTER TABLE "TimeOff"
ADD CONSTRAINT time_off_valid CHECK ("endsAt" > "startsAt");