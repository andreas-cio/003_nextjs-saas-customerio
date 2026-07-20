import Link from "next/link";
import { SubscribeButton } from "./subscribe-button";

const stack = [
  {
    name: "Clerk",
    role: "Drop-in authentication — sign-in, sign-up, and user management",
  },
  {
    name: "Stripe Billing",
    role: "Subscription checkout and webhooks for a $10/month plan",
  },
  {
    name: "Customer.io",
    role: "Lifecycle email — welcome, subscription confirmed, payment failed",
  },
  {
    name: "Neon Postgres",
    role: "Serverless Postgres storing users and subscription state",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">
          nextjs-saas-customerio
        </span>
        <nav className="flex gap-4 text-sm">
          <Link href="/dashboard" className="hover:underline">
            Dashboard
          </Link>
        </nav>
      </header>

      <section className="mt-24">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          SaaS billing,
          <br />
          lifecycle email done right.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          A subscription starter where Stripe handles the money and
          Customer.io handles the moments that matter — welcome emails when
          users arrive, confirmations when they subscribe, and saves when
          payments fail. All editable in your workspace, not buried in code.
        </p>
        <div className="mt-8 flex gap-3">
          <Link
            href="/dashboard"
            className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Open dashboard
          </Link>
        </div>
      </section>

      <section className="mt-16 max-w-sm rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h2 className="font-semibold">Starter plan</h2>
        <p className="mt-1 text-3xl font-bold">
          $10<span className="text-base font-normal text-zinc-500">/month</span>
        </p>
        <ul className="mt-4 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
          <li>Stripe Checkout subscription</li>
          <li>Confirmation email via Customer.io</li>
          <li>Payment-failure saves via webhook</li>
        </ul>
        <div className="mt-6">
          <SubscribeButton />
        </div>
      </section>

      <section className="mt-16 grid gap-4 sm:grid-cols-2">
        {stack.map((item) => (
          <div
            key={item.name}
            className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800"
          >
            <h2 className="font-semibold">{item.name}</h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {item.role}
            </p>
          </div>
        ))}
      </section>

      <footer className="mt-auto pt-20 text-xs text-zinc-500">
        Generated with <code>stripe projects build</code>. Sandbox Customer.io
        workspaces deliver email to verified test recipients only.
      </footer>
    </main>
  );
}
