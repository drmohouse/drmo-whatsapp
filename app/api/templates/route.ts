import { guard } from "@/lib/auth";
import { listTemplates } from "@/lib/meta";

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  try {
    return Response.json(await listTemplates());
  } catch (err) {
    const error = err instanceof Error ? err.message : "Could not load templates.";
    return Response.json({ error }, { status: 502 });
  }
}
