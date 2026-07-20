# Next.js SaaS + Customer.io Starter

Subscription SaaS starter where **Stripe handles the money and Customer.io
handles the moments** — welcome emails when users arrive, confirmations when
they subscribe, saves when payments fail. Every message is a transactional
message in your Customer.io workspace with delivery metrics and editable
content.

## Stack

- [Next.js](https://nextjs.org) App Router + Tailwind CSS
- [Clerk](https://clerk.com) — drop-in authentication
- [Stripe](https://stripe.com) — Checkout subscription billing ($10/month starter plan)
- [Neon](https://neon.tech) — serverless Postgres for users and subscription state
- [Customer.io](https://customer.io) — lifecycle email delivery
- [Vercel](https://vercel.com) — hosting via `npm run deploy`

## Quick start (via Stripe Projects)

```bash
stripe projects build my-app
```

Then:

```bash
npm run dev
```

`npm run dev` extracts the Clerk SDK keys from the provisioned
`CLERK_ENVIRONMENTS` variable automatically. Open http://localhost:3000 and
sign in — your welcome email goes out through Customer.io on first dashboard
visit.

## Manual setup

If services weren't provisioned automatically:

```bash
stripe plugin install projects
stripe projects init
stripe projects add customerio/builder:sandbox
stripe projects add customerio/workspace
stripe projects add Clerk/auth
stripe projects add neon/free
stripe projects add neon/postgres
stripe projects add vercel/project
stripe projects env --pull
```

The provisioned credentials cover auth, database, and email with no `.env`
editing:

- Clerk keys come from `CLERK_ENVIRONMENTS` (normalized by `npm run dev`).
- `NEON_POSTGRES_CONNECTION_STRING` is the database (tables auto-create on
  first use; set `DATABASE_URL` to override).
- `CUSTOMERIO_WORKSPACE_SA_TOKEN` doubles as the transactional email
  credential in sandbox; the from-address is auto-discovered from your
  workspace's starter sending domain.

## Billing setup (manual)

Stripe Projects doesn't provision Stripe API keys. To enable checkout:

1. Add a test-mode `STRIPE_SECRET_KEY` to `.env.local`
   (https://dashboard.stripe.com/test/apikeys).
2. `npm run setup:stripe` — creates the $10/month product and price and
   writes `STRIPE_PRODUCT_ID` / `STRIPE_PRICE_ID` to `.env.local`.
3. For webhooks locally:
   `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and put
   the printed signing secret in `STRIPE_WEBHOOK_SECRET`.

Until then, the subscribe button returns clear setup instructions instead of
failing.

## Lifecycle emails in this starter

| Moment | Trigger | Customer.io message id |
|---|---|---|
| Welcome | First dashboard visit | `welcome` |
| Subscription confirmed | `checkout.session.completed` webhook | `subscription_confirmed` |
| Payment failed | `invoice.payment_failed` webhook | `payment_failed` |

All go through `lib/customerio.ts` with `auto_create: true`, so they appear
in your workspace under stable ids — move the content into Design Studio to
edit copy without deploys.

## Sandbox note

Customer.io **sandbox (Builder) workspaces deliver email to verified test
recipients only** — the address the workspace was provisioned with works out
of the box. Going live removes the restriction.

## Deploy

```bash
npm run deploy
```

Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, the Clerk keys, and the
Customer.io / database variables in the Vercel project environment, and point
a production Stripe webhook at `/api/webhooks/stripe`.

## Routes

- `/` — landing page with pricing
- `/dashboard` — protected; shows subscription status (Clerk sign-in)
- `/api/checkout` — creates the Stripe Checkout session
- `/api/webhooks/stripe` — subscription + payment-failure webhook
