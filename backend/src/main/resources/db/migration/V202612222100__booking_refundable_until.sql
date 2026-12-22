-- The refund deadline is frozen in the booking: what the player was shown does not move
-- when the club changes its rule. Null for bookings the club makes itself.
ALTER TABLE booking ADD COLUMN refundable_until timestamptz;

-- Online bookings made before this column get what their club says today. Hours are an
-- exact interval: no time zone or daylight saving is involved.
UPDATE booking
SET refundable_until = booking.starts_at - make_interval(hours => club.cancellation_deadline_hours)
FROM club
WHERE club.id = booking.club_id AND booking.kind = 'ONLINE';

ALTER TABLE booking
    ADD CONSTRAINT booking_refundable_until_check CHECK (kind <> 'ONLINE' OR refundable_until IS NOT NULL);
