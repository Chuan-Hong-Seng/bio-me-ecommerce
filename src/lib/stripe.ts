import Stripe from "stripe";

let client: Stripe | null = null;

/** Stripe client, created on first use so builds work without the key. */
export function getStripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
    client = new Stripe(key);
  }
  return client;
}

/** Link to a payment in the Stripe dashboard (test mode while the key is a test key). */
export function stripeDashboardUrl(paymentIntent: string) {
  const test = process.env.STRIPE_SECRET_KEY?.startsWith("sk_test") ? "test/" : "";
  return `https://dashboard.stripe.com/${test}payments/${paymentIntent}`;
}
