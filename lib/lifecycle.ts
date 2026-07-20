import { isConfigured, sendTransactionalEmail } from "./customerio";
import { dbConfigured, query } from "./db";

async function send(
  email: string,
  messageId: string,
  subject: string,
  body: string
) {
  if (process.env.NODE_ENV === "development" && !(await isConfigured())) {
    console.warn(
      `[dev] Customer.io is not configured — would send "${messageId}" to ${email}.`
    );
    return;
  }
  await sendTransactionalEmail({ to: email, messageId, subject, body });
}

/**
 * Send the welcome email once, on the user's first dashboard visit.
 * welcomed_at is set regardless of send outcome so a transient email failure
 * never turns into repeat welcomes.
 */
export async function welcomeOnFirstVisit(userId: string, email: string) {
  if (!dbConfigured()) return;

  const { rows } = await query<{ welcomed_at: string | null }>(
    `INSERT INTO users (user_id, email) VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email
     RETURNING welcomed_at`,
    [userId, email]
  );
  if (rows[0]?.welcomed_at) return;

  await query(`UPDATE users SET welcomed_at = now() WHERE user_id = $1`, [
    userId,
  ]);
  try {
    await send(
      email,
      "welcome",
      "Welcome!",
      [
        `<h1>Welcome aboard</h1>`,
        `<p>Your account is ready. This welcome email — like every other`,
        ` message in this app — was sent through Customer.io.</p>`,
      ].join("\n")
    );
  } catch (error) {
    console.error("welcome email failed", error);
  }
}

export async function sendSubscriptionConfirmed(email: string) {
  await send(
    email,
    "subscription_confirmed",
    "Your subscription is active",
    [
      `<h1>You're subscribed 🎉</h1>`,
      `<p>Your subscription is active. Manage it any time from your dashboard.</p>`,
    ].join("\n")
  );
}

export async function sendPaymentFailed(email: string) {
  await send(
    email,
    "payment_failed",
    "We couldn't process your payment",
    [
      `<h1>Payment failed</h1>`,
      `<p>Your latest payment didn't go through. Please update your payment`,
      ` method to keep your subscription active.</p>`,
    ].join("\n")
  );
}
