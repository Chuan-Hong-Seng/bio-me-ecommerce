-- Notifications for store staff, shown under the bell in the admin header.
CREATE TABLE IF NOT EXISTS admin_notification (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- new_order | payment_failed | refunded | dispute | order_waiting | order_cancelled | certificate_request
  kind       text        NOT NULL,
  title      text        NOT NULL,
  body       text        NOT NULL DEFAULT '',
  href       text,
  order_id   bigint      REFERENCES customer_order(id) ON DELETE CASCADE,
  -- Stops the same event (e.g. a webhook retried by Stripe) from notifying twice.
  dedupe_key text        UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_notification_created_idx ON admin_notification (created_at DESC);

-- Read state is per admin, so one person reading doesn't hide it from the others.
CREATE TABLE IF NOT EXISTS admin_notification_read (
  notification_id bigint      NOT NULL REFERENCES admin_notification(id) ON DELETE CASCADE,
  user_id         text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  read_at         timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notification_id, user_id)
);
