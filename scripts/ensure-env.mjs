import { promises as fs } from "node:fs";
import path from "node:path";

// Load .env / .env.local (without overriding real env) and normalize the
// Clerk credentials Stripe Projects injects.
//
// Stripe Projects' clerk/auth provisioning writes CLERK_ENVIRONMENTS — a JSON
// blob of per-environment keys — instead of the standard
// NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY / CLERK_SECRET_KEY pair the Clerk SDK
// expects. This script extracts the development keys into .env.local once.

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
const fileValues = {};
for (const fileName of [".env", ".env.local"]) {
  try {
    Object.assign(
      fileValues,
      parseEnvFile(await fs.readFile(path.join(cwd, fileName), "utf8"))
    );
  } catch {
    // File missing — fine.
  }
}
for (const [key, value] of Object.entries(fileValues)) {
  if (!(key in process.env)) process.env[key] = value;
}

const havePublishable = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
const haveSecret = Boolean(process.env.CLERK_SECRET_KEY);

if (havePublishable && haveSecret) {
  process.exit(0);
}

const environments = process.env.CLERK_ENVIRONMENTS;
if (!environments) {
  console.warn(
    "[ensure-env] Clerk is not configured — /dashboard will show setup instructions.\n" +
      "[ensure-env] Provision it with `stripe projects add Clerk/auth` and pull env vars, or set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY."
  );
  process.exit(0);
}

let parsed;
try {
  parsed = JSON.parse(environments);
} catch {
  console.warn("[ensure-env] CLERK_ENVIRONMENTS is not valid JSON — skipping Clerk key extraction.");
  process.exit(0);
}

const environment = parsed.development ?? Object.values(parsed)[0];
if (!environment?.publishable_key || !environment?.secret_key) {
  console.warn("[ensure-env] CLERK_ENVIRONMENTS has no usable keys — skipping.");
  process.exit(0);
}

const additions = [];
if (!havePublishable) {
  additions.push(`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${environment.publishable_key}`);
}
if (!haveSecret) {
  additions.push(`CLERK_SECRET_KEY=${environment.secret_key}`);
}

const envLocalPath = path.join(cwd, ".env.local");
let existing = "";
try {
  existing = await fs.readFile(envLocalPath, "utf8");
} catch {
  // No .env.local yet.
}

const block = additions.join("\n");
await fs.writeFile(
  envLocalPath,
  (existing ? existing.replace(/\n?$/, "\n") : "") + block + "\n"
);
console.log(
  `[ensure-env] Extracted Clerk ${additions.length === 2 ? "keys" : "key"} from CLERK_ENVIRONMENTS into .env.local.`
);
