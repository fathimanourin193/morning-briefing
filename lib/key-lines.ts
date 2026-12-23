// Picks the 1-2 most useful sentences from an email body, without any AI.
// Runs on our own server: the email never leaves it.

import { senderName } from "./format";
import { resolveDue } from "./due";

export type KeyLines = {
  text: string;
  /** The picked sentences that make up `text`. */
  sentences: string[];
  /** A date or time found in `text`, to show in bold. */
  highlight: string | null;
};

export type Priority = "high" | "medium" | "low";

const MAX_SENTENCES = 2;
const MAX_SENTENCE_CHARS = 170;

const REQUEST =
  /\b(please|pls|kindly|can you|could you|would you|will you|need(s|ed)? (you|to)|let me know|make sure|remember to|don'?t forget|required|must|action required|asap|urgent(ly)?|confirm|reply|respond|submit|send|review|share|complete|sign|update|schedule|book|pay|attend|join|prepare|fill|bring|approve|check)\b/i;

const WEEKDAY = "(?:mon|tue(?:s)?|wed(?:nes)?|thu(?:r(?:s)?)?|fri|sat(?:ur)?|sun)(?:day)?";
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep(?:t)?|oct|nov|dec)[a-z]*";
const TIME = "\\d{1,2}(?::\\d{2})?\\s?(?:am|pm|a\\.m\\.|p\\.m\\.)";
const DAY_WORD =
  "(?:today|tonight|tomorrow|this (?:morning|afternoon|evening|week|weekend)|next week|end of (?:the )?(?:day|week|month)|eod|eow)";
const DATE = [
  `${DAY_WORD}`,
  // "Friday, 18 Dec" but not the "5" of "Friday 5 PM"
  `(?:next |this )?${WEEKDAY}(?:,? \\d{1,2}(?:st|nd|rd|th)?(?![\\d:]|\\s?(?:am|pm|a\\.m|p\\.m))(?: ${MONTH})?)?`,
  `\\d{1,2}(?:st|nd|rd|th)? ${MONTH}(?: \\d{4})?`,
  `${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?`,
  `\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?`,
].join("|");
const WHEN = new RegExp(`\\b(?:(?:${DATE})(?:,?\\s*(?:at\\s+)?${TIME})?|${TIME})(?![a-z])`, "i");

const PLEASANTRY = /\b(hope (you|this|all|everything)|how are you|trust you are|thanks? (you )?for (your|the) (email|message|reply|time))\b/i;
const GREETING = /^(hi|hello|hey|dear|good (morning|afternoon|evening)|greetings)\b[^.!?\n]{0,40}?([,!:-]|$)\s*/i;
const SIGN_OFF = /^(--\s*$|thanks|thank you|regards|best|cheers|sincerely|warm(est)? regards|kind regards|br,?$|sent from my)\b/i;
const REPLY_MARKER = /^(on .+wrote:?$|-{2,}\s*original message|_{5,}|from: .+ sent: )/i;
const FORWARD_MARKER = /^-{2,}\s*forwarded message/i;
const FORWARD_HEADER = /^(from|date|sent|subject|to|cc):/i;
const BULLET = /^\s*([-*•]|\d+[.)])\s+/;

/** Body lines worth reading: no quoted replies, signatures, links or forward headers. */
function cleanLines(body: string): string[] {
  const out: string[] = [];
  let inForwardHeader = false;

  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw
      .replace(/<?https?:\/\/\S+>?/g, "")
      .replace(/<mailto:[^>]+>/g, "")
      .trim();

    if (FORWARD_MARKER.test(line)) {
      inForwardHeader = true;
      continue;
    }
    if (inForwardHeader) {
      if (FORWARD_HEADER.test(line) || line === "") continue;
      inForwardHeader = false;
    }
    if (REPLY_MARKER.test(line)) break;
    if (SIGN_OFF.test(line) && line.length < 40 && out.some((l) => l !== "")) break;
    if (line.startsWith(">")) continue;
    if (/unsubscribe|view (it |this )?in (your )?browser/i.test(line)) continue;

    out.push(line);
  }
  return out;
}

/** Joins wrapped lines into paragraphs, keeps bullets apart, then splits sentences. */
function toSentences(lines: string[]): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const line of lines) {
    if (line === "" || BULLET.test(line)) {
      if (current) chunks.push(current);
      current = line.replace(BULLET, "");
      if (line === "") current = "";
      continue;
    }
    current = current ? `${current} ${line}` : line;
  }
  if (current) chunks.push(current);

  return chunks
    .flatMap((c) => c.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/))
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function shorten(s: string): string {
  if (s.length <= MAX_SENTENCE_CHARS) return s;
  const cut = s.slice(0, MAX_SENTENCE_CHARS);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:-]$/, "") + "…";
}

function score(s: string): number {
  const words = s.split(" ").length;
  if (words < 3) return -1;
  let points = 0;
  if (REQUEST.test(s)) points += 3;
  if (WHEN.test(s)) points += 3;
  if (s.endsWith("?")) points += 2;
  if (PLEASANTRY.test(s)) points -= 4;
  return points;
}

export function keyLines(body: string | null | undefined): KeyLines | null {
  if (!body?.trim()) return null;

  const sentences = toSentences(cleanLines(body));
  if (sentences.length > 0) sentences[0] = sentences[0].replace(GREETING, "").trim();
  const usable = sentences
    .map((s, i) => ({ s, i, points: score(s) }))
    .filter((x) => x.s.split(" ").length >= 3);
  if (usable.length === 0) return null;

  let picked = usable
    .filter((x) => x.points > 0)
    .toSorted((a, b) => b.points - a.points || a.i - b.i)
    .slice(0, MAX_SENTENCES);
  // Nothing stood out: fall back to the start of the email
  if (picked.length === 0) picked = usable.filter((x) => x.points >= 0).slice(0, MAX_SENTENCES);
  if (picked.length === 0) return null;

  const chosen = picked.toSorted((a, b) => a.i - b.i).map((x) => shorten(x.s));
  const text = chosen.join(" ");
  const highlight = text.match(WHEN)?.[0] ?? null;
  return { text, sentences: chosen, highlight };
}

// ---------- Priority and to-do items for emails Gemini never saw ----------

const HIGH = /\b(urgent(ly)?|asap|immediately|action required|today|tonight|tomorrow|eod|end of (the )?day)\b/i;

/** High: urgent words or a deadline today/tomorrow. Medium: a request or a date. Low: the rest. */
export function rulePriority(subject: string, body: string | null | undefined): Priority {
  const text = `${subject} ${keyLines(body)?.text ?? ""}`;
  if (HIGH.test(text)) return "high";
  if (REQUEST.test(text) || WHEN.test(text)) return "medium";
  return "low";
}

const ASK_PREFIX =
  /\b(?:please|pls|kindly|can you|could you|would you|will you|(?:i )?need(?:s)? you to|make sure (?:to|you)|remember to|don'?t forget to)\s+/i;
const IMPERATIVE =
  /^(?:also,?\s+|and\s+)?(?:confirm|reply|respond|submit|send|review|share|complete|sign|update|schedule|book|pay|attend|join|prepare|fill|bring|approve|check|call|email|read|register|renew|upload|finish|fix)\b/i;
const DEADLINE_TAIL = new RegExp(
  `\\s+(?:(?:by|before|on|until|till|at|latest by|no later than)\\s+)?(?:${WHEN.source})`,
  "i"
);
const CLAUSE_END = /\s+(?:so that|so|because|since|as soon as|if possible|when you can)\b|[,;:]\s|[.!?](?:\s|$)/i;
const MAX_TITLE_CHARS = 60;

/** "send the final Q4 numbers by Wednesday 5 PM so I can…" -> "Send the final Q4 numbers" */
function actionTitle(action: string): string | null {
  let t = action;
  const due = t.search(DEADLINE_TAIL);
  if (due > 0) t = t.slice(0, due);
  const end = t.search(CLAUSE_END);
  if (end > 0) t = t.slice(0, end);
  t = t.replace(/[\s.!?,;:]+$/, "").trim();
  if (t.split(" ").length < 2) return null;
  if (t.length > MAX_TITLE_CHARS) t = t.slice(0, t.lastIndexOf(" ", MAX_TITLE_CHARS)) + "…";
  return t[0].toUpperCase() + t.slice(1);
}

export type RuleTask = { title: string; priority: Priority; due: string | null; source: "email" };

/** A to-do item made from an email's key lines, or null if it asks for nothing. */
export function ruleTask(email: {
  from: string;
  subject: string;
  body: string | null;
  receivedAt?: Date;
}): RuleTask | null {
  const lines = keyLines(email.body);
  if (!lines) return null;

  let title: string | null = null;
  for (const s of lines.sentences) {
    const ask = ASK_PREFIX.exec(s);
    const action = ask ? s.slice(ask.index + ask[0].length) : IMPERATIVE.test(s) ? s : null;
    title = action ? actionTitle(action) : null;
    if (title) break;
  }
  if (!title && lines.sentences.some((s) => s.endsWith("?") || /\blet me know\b/i.test(s))) {
    const name = senderName(email.from).split(" ")[0] || "sender";
    title = `Reply to ${name}`;
  }
  if (!title) return null;

  // "tomorrow 5 PM" counts from the day the email arrived; keep the words if they can't be pinned to a day
  const due = (email.receivedAt && resolveDue(lines.highlight, email.receivedAt)) || lines.highlight;
  return { title, priority: rulePriority(email.subject, email.body), due, source: "email" };
}
