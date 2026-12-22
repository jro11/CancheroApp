-- The jobs of payment need the club of a payment to choose the credentials of the
-- provider. The composite key keeps it the same as the club of the booking.
ALTER TABLE booking ADD CONSTRAINT booking_id_club_id_key UNIQUE (id, club_id);

ALTER TABLE payment ADD COLUMN club_id uuid;
UPDATE payment p SET club_id = b.club_id FROM booking b WHERE b.id = p.booking_id;
ALTER TABLE payment ALTER COLUMN club_id SET NOT NULL;

ALTER TABLE payment DROP CONSTRAINT payment_booking_id_fkey;
ALTER TABLE payment ADD CONSTRAINT payment_booking_id_club_id_fkey
    FOREIGN KEY (booking_id, club_id) REFERENCES booking (id, club_id) ON DELETE CASCADE;

-- Notifications not processed to the end are looked for by a job.
CREATE INDEX payment_webhook_unfinished_idx ON payment_webhook_event (provider, provider_order_id, received_at DESC) WHERE processed_at IS NULL;
