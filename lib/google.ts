import { google } from "googleapis";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getGoogleAuth() {
  const account = await prisma.account.findFirst({
    where: { providerId: "google" },
  });
  if (!account) throw new Error("No Google account connected. Sign in first.");

  const { accessToken } = await auth.api.getAccessToken({
    body: { accountId: account.id, userId: account.userId },
  });

  const oauth2 = new google.auth.OAuth2();
  oauth2.setCredentials({ access_token: accessToken });
  return oauth2;
}

export async function getGmailClient() {
  return google.gmail({ version: "v1", auth: await getGoogleAuth() });
}

export async function getCalendarClient() {
  return google.calendar({ version: "v3", auth: await getGoogleAuth() });
}