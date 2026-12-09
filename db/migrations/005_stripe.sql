-- Stripe Checkout: link each order to its Checkout Session and PaymentIntent.

ALTER TABLE customer_order
  ADD COLUMN IF NOT EXISTS stripe_session_id     text UNIQUE,
  ADD COLUMN IF NOT EXISTS stripe_payment_intent text,
  -- What the shopper paid with, e.g. {"type":"card","brand":"visa","last4":"4242","receiptUrl":"https://…"}.
  ADD COLUMN IF NOT EXISTS payment_details       jsonb;

-- Each order number is unique already; this keeps the next number easy to generate.
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 10001;
