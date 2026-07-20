import { promises as fs } from "node:fs";
import path from "node:path";

// Create the starter subscription product ($10/month) and persist the ids.
// Requires STRIPE_SECRET_KEY (not provisioned by Stripe Projects — grab a
// test key from https://dashboard.stripe.com/test/apikeys).

function parseEnvFile(contents) {
  const values = {};
  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) continue;
    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) values[key] = value;
  }
  return values;
}

const cwd = process.cwd();
for (const fileName of [".env", ".env.local"]) {
  try {
    const values = parseEnvFile(await fs.readFile(path.join(cwd, fileName), "utf8"));
    for (const [key, value] of Object.entries(values)) {
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    // File missing — fine.
  }
}

const secretKey = process.env.STRIPE_SECRET_KEY;
if (!secretKey) {
  console.error(
    "[setup-stripe] STRIPE_SECRET_KEY is not set. Add a test-mode key to .env.local, then re-run `npm run setup:stripe`."
  );
  process.exit(1);
}

if (process.env.STRIPE_PRODUCT_ID && process.env.STRIPE_PRICE_ID) {
  console.log(
    "[setup-stripe] STRIPE_PRODUCT_ID and STRIPE_PRICE_ID already set — nothing to do."
  );
  process.exit(0);
}

const { default: Stripe } = await import("stripe");
const stripe = new Stripe(secretKey);

const product = await stripe.products.create({
  name: "SaaS Starter Plan",
  description: "Starter subscription created by nextjs-saas-customerio",
});
const price = await stripe.prices.create({
  product: product.id,
  unit_amount: 1000,
  currency: "usd",
  recurring: { interval: "month" },
});

const envLocalPath = path.join(cwd, ".env.local");
let existing = "";
try {
  existing = await fs.readFile(envLocalPath, "utf8");
} catch {
  // No .env.local yet.
}
await fs.writeFile(
  envLocalPath,
  (existing ? existing.replace(/\n?$/, "\n") : "") +
    `STRIPE_PRODUCT_ID=${product.id}\nSTRIPE_PRICE_ID=${price.id}\n`
);

console.log(`[setup-stripe] Created product ${product.id} and price ${price.id} ($10/month).`);
console.log("[setup-stripe] Ids written to .env.local. Restart the dev server.");
