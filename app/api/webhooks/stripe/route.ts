import { NextResponse } from "next/server";
import Stripe from "stripe";
import { dbConfigured, query } from "@/lib/db";
import {
  sendPaymentFailed,
  sendSubscriptionConfirmed,
} from "@/lib/lifecycle";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json(
      { error: "Stripe is not configured." },
      { status: 503 }
    );
  }

  const stripe = new Stripe(secretKey);
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;
  if (webhookSecret && signature) {
    try {
      event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    } catch {
      return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
    }
  } else if (process.env.NODE_ENV === "development") {
    // Local testing without `stripe listen` — accept unverified events.
    console.warn(
      "[webhook] STRIPE_WEBHOOK_SECRET not set — accepting unverified event (development only)."
    );
    event = JSON.parse(payload) as Stripe.Event;
  } else {
    return NextResponse.json(
      { error: "Missing STRIPE_WEBHOOK_SECRET." },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.client_reference_id;
      const email = session.customer_details?.email;

      if (userId && dbConfigured()) {
        await query(
          `INSERT INTO subscriptions (user_id, stripe_customer_id, stripe_subscription_id, status)
           VALUES ($1, $2, $3, 'active')
           ON CONFLICT (user_id) DO UPDATE SET
             stripe_customer_id = EXCLUDED.stripe_customer_id,
             stripe_subscription_id = EXCLUDED.stripe_subscription_id,
             status = 'active'`,
          [
            userId,
            typeof session.customer === "string" ? session.customer : null,
            typeof session.subscription === "string" ? session.subscription : null,
          ]
        );
      }
      if (email) {
        try {
          await sendSubscriptionConfirmed(email);
        } catch (error) {
          console.error("subscription_confirmed email failed", error);
        }
      }
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const email = invoice.customer_email;
      if (email) {
        try {
          await sendPaymentFailed(email);
        } catch (error) {
          console.error("payment_failed email failed", error);
        }
      }
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      if (dbConfigured()) {
        await query(
          `UPDATE subscriptions SET status = 'canceled' WHERE stripe_subscription_id = $1`,
          [subscription.id]
        );
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
