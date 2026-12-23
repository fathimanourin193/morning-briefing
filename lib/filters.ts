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

// NEW: words that usually mean "act on this soon"
const URGENT_WORDS = [
  "deadline",
  "due",
  "submit",
  "submission",
  "interview",
  "meeting",
  "urgent",
  "asap",
  "tomorrow",
  "today",
];

// NEW: shared helper — true if any word appears as a whole word (plurals too)
function hasWord(text: string, words: string[]): boolean {
  return words.some((w) => new RegExp(`\\b${w}s?\\b`, "i").test(text));
}

export function isSensitive(from: string, subject: string): boolean {
  return hasWord(`${from} ${subject}`, SENSITIVE_WORDS);
}

// NEW: checks subject + preview text for urgent words
export function looksUrgent(subject: string, snippet: string): boolean {
  return hasWord(`${subject} ${snippet}`, URGENT_WORDS);
}

export type SenderRule = { sender: string; action: "important" | "mute" };

export function classifyEmail(email: EmailHeader, rules: SenderRule[] = []): Label {
  if (isSensitive(email.from, email.subject)) return "bill";

  const from = email.from.toLowerCase();
  const rule = rules.find((r) => from.includes(r.sender.toLowerCase()));
  if (rule?.action === "mute") return "skipped";
  if (rule?.action === "important") return "important";

  if (email.isNewsletter) return "skipped";

  if (looksUrgent(email.subject, email.snippet)) return "important"; // NEW: safety net
  if (email.labels.includes("IMPORTANT")) return "important"; // trust Gmail
  return "skipped";
}