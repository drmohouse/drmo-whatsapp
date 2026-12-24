const GRAPH = "https://graph.facebook.com/v23.0";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
}

export async function graph<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${GRAPH}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env("META_WHATSAPP_TOKEN")}`,
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = body.error;
    throw new Error(
      `${e?.code ?? res.status}: ${e?.error_data?.details ?? e?.message ?? "Meta rejected the request."}`,
    );
  }
  return body as T;
}

export async function sendToMeta(message: Record<string, unknown>): Promise<string> {
  const data = await graph<{ messages?: { id: string }[] }>(
    `${env("META_WHATSAPP_PHONE_NUMBER_ID")}/messages`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...message }),
    },
  );
  const id = data.messages?.[0]?.id;
  if (!id) throw new Error("Meta did not return a message id.");
  return id;
}

export async function uploadMedia(file: File): Promise<string> {
  const form = new FormData();
  form.set("messaging_product", "whatsapp");
  form.set("type", file.type);
  form.set("file", file, file.name);
  const data = await graph<{ id: string }>(
    `${env("META_WHATSAPP_PHONE_NUMBER_ID")}/media`,
    { method: "POST", body: form },
  );
  return data.id;
}

export type Template = {
  name: string;
  language: string;
  body: string;
  params: string[]; // placeholder keys, in order of appearance
  named: boolean;
};

type RawTemplate = {
  name: string;
  language: string;
  status: string;
  parameter_format?: string;
  components: { type: string; text?: string }[];
};

export async function listTemplates(): Promise<Template[]> {
  const data = await graph<{ data: RawTemplate[] }>(
    `${env("META_WHATSAPP_BUSINESS_ACCOUNT_ID")}/message_templates?fields=name,language,status,parameter_format,components&limit=100`,
  );
  return data.data
    .filter((t) => t.status === "APPROVED")
    .map((t) => {
      const body = t.components.find((c) => c.type === "BODY")?.text ?? "";
      const params = [...new Set([...body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))];
      return {
        name: t.name,
        language: t.language,
        body,
        params,
        named: t.parameter_format === "NAMED",
      };
    });
}
