import type { EmailHeader } from "@/lib/gmail";

export type Label = "important" | "bill" | "skipped";

const SENSITIVE_WORDS = [
  "bank",
  "otp",
  "one time password",
  "one-time password",
  "verification code",
  "payment",
  "upi",
  "credit card",
  "debit card",
  "card ending",
  "statement",
  "transaction",
  "debited",
  "credited",
  "netbanking",
  "net banking",
  "emi",
  "loan",
  "invoice",
  "bill",
];

export function isSensitive(from: string, subject: string): boolean {
  const text = `${from} ${subject}`.toLowerCase();
  return SENSITIVE_WORDS.some((w) => new RegExp(`\\b${w}s?\\b`, "i").test(text));
}

export type SenderRule = { sender: string; action: "important" | "mute" };

export function classifyEmail(email: EmailHeader, rules: SenderRule[] = []): Label {
  if (isSensitive(email.from, email.subject)) return "bill";

  const from = email.from.toLowerCase();
  const rule = rules.find((r) => from.includes(r.sender.toLowerCase()));
  if (rule?.action === "mute") return "skipped";
  if (rule?.action === "important") return "important";

  if (email.isNewsletter) return "skipped";
  return "important";
}