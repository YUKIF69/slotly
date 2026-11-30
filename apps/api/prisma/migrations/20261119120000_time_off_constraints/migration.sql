ALTER TABLE "TimeOff"
ADD CONSTRAINT "time_off_no_overlap" EXCLUDE USING gist (
        "providerId" WITH =,
        tstzrange("startsAt", "endsAt", '[)') WITH &&
    );