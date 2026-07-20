import { NextResponse } from "next/server";
import Stripe from "stripe";
import { auth, currentUser } from "@clerk/nextjs/server";
import { clerkConfigured } from "@/lib/clerk";

export async function POST(request: Request) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const priceId = process.env.STRIPE_PRICE_ID;

  if (!secretKey || !priceId) {
    return NextResponse.json(
      {
        error: "Stripe billing is not configured.",
        hint: "Set STRIPE_SECRET_KEY in .env.local, then run `npm run setup:stripe` to create the starter product and price.",
      },
      { status: 503 }
    );
  }

  if (!clerkConfigured()) {
    return NextResponse.json(
      {
        error: "Authentication is not configured.",
        hint: "Provision Clerk with `stripe projects add Clerk/auth`, pull env vars, and restart.",
      },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in before subscribing.", hint: "Open /dashboard to sign in first." },
      { status: 401 }
    );
  }
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;

  const origin =
    request.headers.get("origin") ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const stripe = new Stripe(secretKey);
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: userId,
    customer_email: email,
    success_url: `${origin}/dashboard?checkout=success`,
    cancel_url: `${origin}/?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
