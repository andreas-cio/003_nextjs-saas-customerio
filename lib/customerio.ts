const API_HOSTS: Record<string, string> = {
  us: "https://api.customer.io",
  eu: "https://api-eu.customer.io",
};

const FLY_HOSTS: Record<string, string> = {
  us: "https://us.fly.customer.io",
  eu: "https://eu.fly.customer.io",
};

function region(): string {
  const value = (process.env.CUSTOMERIO_REGION || "us").toLowerCase();
  return value in API_HOSTS ? value : "us";
}

/**
 * The transactional Bearer credential. Stripe Projects' customerio/workspace
 * provisioning injects CUSTOMERIO_WORKSPACE_SA_TOKEN — in a sandbox (Builder)
 * workspace that token is accepted directly by the Transactional API. Set
 * CUSTOMERIO_APP_API_KEY to override it (recommended once you go live).
 */
function apiKey(): string | undefined {
  return (
    process.env.CUSTOMERIO_APP_API_KEY ||
    process.env.CUSTOMERIO_WORKSPACE_SA_TOKEN
  );
}

let discoveredFrom: string | undefined;

/**
 * The from address. Set CUSTOMERIO_FROM_EMAIL explicitly, or — when running
 * on credentials provisioned by Stripe Projects — the starter sending domain
 * is discovered from the workspace automatically (hello@<starter-domain>).
 */
async function fromEmail(): Promise<string | undefined> {
  if (process.env.CUSTOMERIO_FROM_EMAIL) {
    return process.env.CUSTOMERIO_FROM_EMAIL;
  }
  if (discoveredFrom) {
    return discoveredFrom;
  }

  const saToken = process.env.CUSTOMERIO_WORKSPACE_SA_TOKEN;
  const workspaceId = process.env.CUSTOMERIO_WORKSPACE_WORKSPACE_ID;
  if (!saToken || !workspaceId) {
    return undefined;
  }

  const fly = FLY_HOSTS[region()];
  const exchange = await fetch(`${fly}/v1/service_accounts/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_secret: saToken,
    }),
  });
  if (!exchange.ok) {
    return undefined;
  }
  const { access_token } = (await exchange.json()) as { access_token: string };

  const response = await fetch(
    `${fly}/v1/environments/${workspaceId}/domains`,
    { headers: { Authorization: `Bearer ${access_token}` } }
  );
  if (!response.ok) {
    return undefined;
  }
  const { domains } = (await response.json()) as {
    domains?: Array<{ domain: string; starter?: boolean; verified?: boolean }>;
  };
  const starter =
    domains?.find((d) => d.starter && d.verified) ??
    domains?.find((d) => d.verified);
  if (!starter) {
    return undefined;
  }

  discoveredFrom = `hello@${starter.domain}`;
  return discoveredFrom;
}

export async function isConfigured(): Promise<boolean> {
  return Boolean(apiKey() && (await fromEmail()));
}

type TransactionalEmail = {
  to: string;
  subject: string;
  body: string;
  /**
   * Stable name for this message in Customer.io. With `auto_create`, the
   * message shows up in your workspace (Deliveries, metrics) under this id.
   */
  messageId: string;
  messageData?: Record<string, unknown>;
};

/**
 * Send a transactional email through the Customer.io App API.
 * https://docs.customer.io/integrations/api/app/#operation/sendEmail
 *
 * Note: in a sandbox (Builder) workspace, emails only deliver to verified
 * test recipients. The email address the workspace was provisioned with is
 * verified out of the box; add others in the Customer.io UI.
 */
export async function sendTransactionalEmail({
  to,
  subject,
  body,
  messageId,
  messageData,
}: TransactionalEmail): Promise<void> {
  const key = apiKey();
  const from = await fromEmail();

  if (!key || !from) {
    throw new Error(
      "Customer.io is not configured. Provision it with `stripe projects add customerio/workspace` and pull env vars, or set CUSTOMERIO_APP_API_KEY and CUSTOMERIO_FROM_EMAIL (see .env.example)."
    );
  }

  const response = await fetch(`${API_HOSTS[region()]}/v1/send/email`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transactional_message_id: messageId,
      auto_create: true,
      identifiers: { email: to },
      to,
      from,
      subject,
      body,
      message_data: messageData ?? {},
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Customer.io send failed (${response.status}): ${detail || response.statusText}`
    );
  }
}
