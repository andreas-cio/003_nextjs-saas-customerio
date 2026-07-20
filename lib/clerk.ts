/**
 * Whether Clerk credentials are available. Stripe Projects injects
 * CLERK_ENVIRONMENTS; scripts/ensure-env.mjs (run by `npm run dev`) extracts
 * the standard SDK vars from it into .env.local.
 */
export function clerkConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );
}
