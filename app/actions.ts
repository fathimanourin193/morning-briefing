"use server";
import { syncEmails, syncEvents } from "@/lib/sync";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTodayBriefing } from "@/lib/briefing";

export async function fetchNow() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");

  const emails = await syncEmails();
  const events = await syncEvents();
  try {
    await createTodayBriefing();
  } catch (err) {
    console.error("Briefing failed:", err);
  }

  return { emails, events }};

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