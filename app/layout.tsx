import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkConfigured } from "@/lib/clerk";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next.js SaaS + Customer.io Starter",
  description:
    "Subscription SaaS starter — Clerk auth, Neon Postgres, Stripe billing, with lifecycle emails sent through Customer.io.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const content = (
    <html lang="en">
      <body className="min-h-dvh">{children}</body>
    </html>
  );

  // ClerkProvider throws without a publishable key; render bare until
  // Clerk is provisioned so the starter always boots.
  return clerkConfigured() ? <ClerkProvider>{content}</ClerkProvider> : content;
}
