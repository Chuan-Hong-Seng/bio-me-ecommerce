import type Stripe from "stripe";
import { markPaymentFailed, markRefundedByPaymentIntent, recordDispute, syncCheckoutSession } from "@/lib/checkout";
import { getStripe } from "@/lib/stripe";

/** Stripe calls this when a Checkout Session is paid, paid later (PayNow), fails or expires, and when a payment is refunded or disputed. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook secret not set", { status: 500 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.expired":
      await syncCheckoutSession(event.data.object as Stripe.Checkout.Session);
      break;
    case "checkout.session.async_payment_failed":
      await markPaymentFailed(event.data.object as Stripe.Checkout.Session);
      break;
    case "charge.dispute.created":
      await recordDispute(event.data.object as Stripe.Dispute);
      break;
    case "charge.refunded": {
      // Only full refunds change the order; partial refunds are noted in Stripe.
      const charge = event.data.object as Stripe.Charge;
      const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      if (pi && charge.amount_refunded >= charge.amount) await markRefundedByPaymentIntent(pi);
      break;
    }
  }
  return Response.json({ received: true });
}
