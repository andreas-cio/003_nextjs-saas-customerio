import { Pool } from "pg";

// Stripe Projects' neon/postgres provisioning injects
// NEON_POSTGRES_CONNECTION_STRING; DATABASE_URL wins when set explicitly.
function connectionString(): string | undefined {
  return (
    process.env.DATABASE_URL || process.env.NEON_POSTGRES_CONNECTION_STRING
  );
}

export function dbConfigured(): boolean {
  return Boolean(connectionString());
}

let pool: Pool | undefined;

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: connectionString() });
  }
  return pool;
}

let schemaReady: Promise<void> | undefined;

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = getPool()
      .query(
        `CREATE TABLE IF NOT EXISTS users (
           user_id TEXT PRIMARY KEY,
           email TEXT,
           welcomed_at TIMESTAMPTZ
         );
         CREATE TABLE IF NOT EXISTS subscriptions (
           user_id TEXT PRIMARY KEY,
           stripe_customer_id TEXT,
           stripe_subscription_id TEXT,
           status TEXT,
           created_at TIMESTAMPTZ DEFAULT now()
         );`
      )
      .then(() => undefined);
  }
  return schemaReady;
}

export async function query<Row extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  params?: unknown[]
) {
  await ensureSchema();
  return getPool().query<Row>(text, params as never);
}
