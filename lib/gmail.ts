import type { gmail_v1 } from "googleapis";
import { getGmailClient } from "@/lib/google";

export type EmailHeader = {
  id: string;
  from: string;
  subject: string;
  date: string;
  isNewsletter: boolean;
  labels: string[]; // NEW: Gmail's own labels, e.g. ["INBOX", "IMPORTANT", "CATEGORY_UPDATES"]
  snippet: string;

};

export async function fetchRecentHeaders(): Promise<EmailHeader[]> {
  const gmail = await getGmailClient();

  const list = await gmail.users.messages.list({
    userId: "me",
    q: "newer_than:1d -category:promotions -category:social -category:forums",
    maxResults: 50,
  });
  const ids = list.data.messages ?? [];

  // Downloads ONE email's details (same code as before, now in its own function)
  async function getHeader(id: string): Promise<EmailHeader> {
    const msg = await gmail.users.messages.get({
      userId: "me",
      id,
      format: "metadata",
      metadataHeaders: ["From", "Subject", "Date", "List-Unsubscribe"],
    });
    const headers = msg.data.payload?.headers ?? [];
    const get = (name: string) =>
      headers.find((h) => h.name === name)?.value ?? "";

    return {
      id,
      from: get("From"),
      subject: get("Subject"),
      date: new Date(Number(msg.data.internalDate)).toISOString(),
      isNewsletter: get("List-Unsubscribe") !== "",
      labels: msg.data.labelIds ?? [],
      snippet: msg.data.snippet ?? "",
    };
  }

  // NEW: download 10 at a time instead of 1 at a time
  const results: EmailHeader[] = [];
  for (let i = 0; i < ids.length; i += 10) {
    const batch = ids.slice(i, i + 10);
    const headers = await Promise.all(batch.map((m) => getHeader(m.id!)));
    results.push(...headers);
  }

  return results;
}

export async function fetchPlainBody(id: string): Promise<string> {
  const gmail = await getGmailClient();
  const msg = await gmail.users.messages.get({ userId: "me", id, format: "full" });
  return findPlainText(msg.data.payload).slice(0, 2000);
}

function findPlainText(part?: gmail_v1.Schema$MessagePart | null): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) {
    return Buffer.from(part.body.data, "base64url").toString("utf-8");
  }
  for (const child of part.parts ?? []) {
    const text = findPlainText(child);
    if (text) return text;
  }
  return "";
}