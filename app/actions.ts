"use server";
import { syncEmails, syncEvents } from "@/lib/sync";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTodayBriefing, type BriefingStatus } from "@/lib/briefing";

export async function fetchNow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  const emails = await syncEmails();
  const events = await syncEvents();
  let briefing: BriefingStatus | "failed";
  try {
    briefing = (await createTodayBriefing()).status;
  } catch (err) {
    console.error("Briefing failed:", err);
    briefing = "failed";
  }

  return { emails, events, briefing };
}

  export async function markNotImportant(emailId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  await prisma.email.update({
    where: { id: emailId },
    data: { label: "skipped" },
  });
}

export async function muteSender(from: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  // "Priya <priya@x.com>" -> "priya@x.com"
  const address = (from.match(/<(.+)>/)?.[1] ?? from).toLowerCase();

  await prisma.rule.upsert({
    where: { sender: address },
    create: { sender: address, action: "mute" },
    update: { action: "mute" },
  });

  await prisma.email.updateMany({
    where: { from: { contains: address, mode: "insensitive" }, label: "important" },
    data: { label: "skipped" },
  });
}

export async function deleteMyData() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  await prisma.$transaction([
    prisma.email.deleteMany(),
    prisma.event.deleteMany(),
    prisma.briefing.deleteMany(),
    prisma.rule.deleteMany(),
  ]);
}
export async function disconnectGoogle() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

    const account = await prisma.account.findFirst({ where: { providerId: "google" } });
  // Ask Better Auth for the real (decrypted) key
  let token: string | undefined;
  if (account) {
    const result = await auth.api.getAccessToken({
      body: { accountId: account.id, userId: account.userId },
    });
    token = result.accessToken;
  }
  // Tell google to cancel it
  if (token) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
    });
  }

  await prisma.$transaction([
    prisma.account.deleteMany({ where: { providerId: "google" } }),
    prisma.session.deleteMany(),
  ]);
}