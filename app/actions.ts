"use server";
import { syncEmails, syncEvents } from "@/lib/sync";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";


export async function fetchNow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  const emails = await syncEmails();
  const events = await syncEvents();
  return { emails, events };
}
