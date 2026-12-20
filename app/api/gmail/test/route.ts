import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { syncEmails } from "@/lib/sync";


export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const count = await syncEmails();
  return Response.json({ saved: count });
}