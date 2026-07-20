import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { UserButton } from "@clerk/nextjs";
import { clerkConfigured } from "@/lib/clerk";
import { dbConfigured, query } from "@/lib/db";
import { welcomeOnFirstVisit } from "@/lib/lifecycle";
import { SubscribeButton } from "../subscribe-button";

// Clerk/db state is read per-request; never freeze this page at build time.
export const dynamic = "force-dynamic";

function SetupNotice() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
      <h1 className="text-2xl font-bold tracking-tight">Clerk isn’t set up yet</h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        Provision authentication and pull credentials, then restart the dev
        server:
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 p-4 text-xs dark:border-zinc-800">
        {`stripe projects add Clerk/auth --accept-tos
stripe projects env --pull
npm run dev`}
      </pre>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        <code>npm run dev</code> extracts the SDK keys from the provisioned
        CLERK_ENVIRONMENTS variable automatically.
      </p>
      <Link href="/" className="mt-6 text-sm text-zinc-500 hover:underline">
        ← Back
      </Link>
    </main>
  );
}

export default async function DashboardPage() {
  if (!clerkConfigured()) {
    return <SetupNotice />;
  }

  const { userId } = await auth();
  if (!userId) {
    redirect("/");
  }
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  let subscriptionStatus: string | undefined;
  let dbNotice: string | undefined;
  if (dbConfigured()) {
    try {
      if (email) {
        await welcomeOnFirstVisit(userId, email);
      }
      const { rows } = await query<{ status: string }>(
        `SELECT status FROM subscriptions WHERE user_id = $1`,
        [userId]
      );
      subscriptionStatus = rows[0]?.status;
    } catch (error) {
      console.error("dashboard db error", error);
      dbNotice = "Database unreachable — check NEON_POSTGRES_CONNECTION_STRING.";
    }
  } else {
    dbNotice =
      "No database configured — provision with `stripe projects add neon/postgres`.";
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-sm font-semibold tracking-tight">Dashboard</span>
        <UserButton />
      </header>

      <section className="mt-16">
        <h1 className="text-3xl font-bold tracking-tight">
          Hey{user?.firstName ? ` ${user.firstName}` : ""} 👋
        </h1>
        <p className="mt-4 text-zinc-600 dark:text-zinc-400">
          Signed in as <strong>{email || userId}</strong>.
        </p>

        <div className="mt-8 rounded-xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
          <h2 className="font-semibold">Subscription</h2>
          {subscriptionStatus ? (
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              Status: <strong>{subscriptionStatus}</strong>. Confirmation and
              payment-failure emails are sent through Customer.io — check
              Deliveries in your workspace.
            </p>
          ) : (
            <div className="mt-3 max-w-xs">
              <p className="mb-4 text-zinc-600 dark:text-zinc-400">
                No active subscription yet.
              </p>
              <SubscribeButton />
            </div>
          )}
          {dbNotice && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
              {dbNotice}
            </p>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-zinc-200 p-5 text-sm dark:border-zinc-800">
          <h2 className="font-semibold">Lifecycle emails in this starter</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-zinc-600 dark:text-zinc-400">
            <li>Welcome — sent by Customer.io on your first visit here.</li>
            <li>Subscription confirmed — sent when checkout completes.</li>
            <li>Payment failed — sent when an invoice payment fails.</li>
          </ol>
        </div>
      </section>
    </main>
  );
}
