Turn this generated app into a real product for the Next.js SaaS + Customer.io Starter.

Follow this workflow:

1. Starter audit
   - Inspect `app/page.tsx`, `app/dashboard/page.tsx`, `app/api/checkout/route.ts`,
     `app/api/webhooks/stripe/route.ts`, `lib/lifecycle.ts`, and `lib/customerio.ts`.
   - Treat the current content as starter framing, not the final product direction.
   - Preserve the billing flow (Stripe Checkout + webhooks) and the Customer.io
     lifecycle email path unless the user explicitly asks to change them.

2. Discovery-first conversation
   - If the product brief is still vague, ask one question at a time instead of jumping into implementation.
   - Confirm the product name before making large product-facing changes when it has not been provided.
   - Cover the product concept, audience, pricing, visual direction, and any references or constraints.

3. Synthesis before coding
   - Summarize the confirmed brief back to the user before large edits.
   - Call out assumptions explicitly.
   - Get approval before turning the starter into the product.

4. Phased implementation
   - Start with the landing page and pricing; make them the visual anchor for the rest of the app.
   - Replace starter copy with product-specific content once the brief is confirmed.
   - Update the product/price via `scripts/setup-stripe.mjs` or the Stripe dashboard to match real pricing.
   - Keep the lifecycle emails on brand: update the subjects and bodies in
     `lib/lifecycle.ts`, or move the content into Customer.io Design Studio and
     send by `transactional_message_id` alone.
   - Avoid generic AI-starter aesthetics. Use a deliberate visual direction with strong typography, color, and composition choices.

5. Verification
   - Run `npm run build`.
   - Exercise sign-in, checkout (test card 4242 4242 4242 4242), and the webhook
     path end to end (remember: sandbox Customer.io workspaces only deliver to
     verified test recipients).
   - Summarize what changed and any follow-up decisions the user should make next.
