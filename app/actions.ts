"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { syncEmails } from "@/lib/sync";

export async function fetchNow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");
  return await syncEmails();
}