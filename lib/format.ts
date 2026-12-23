const IST = "Asia/Kolkata";

const timeFmt = new Intl.DateTimeFormat("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: IST });
const longDateFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: IST,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatTime(d: Date) {
  return timeFmt.format(d).toUpperCase();
}

export function formatLongDate(d: Date) {
  const p = Object.fromEntries(longDateFmt.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "7:42 PM", "7:42 PM yesterday" or "Mon 14 Dec, 7:42 PM" */
export function formatReceived(d: Date, now = new Date()) {
  const day = dayFmt.format(d);
  if (day === dayFmt.format(now)) return formatTime(d);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  if (day === dayFmt.format(yesterday)) return `${formatTime(d)} yesterday`;
  const short = new Intl.DateTimeFormat("en-GB", { timeZone: IST, weekday: "short", day: "numeric", month: "short" });
  return `${short.format(d)}, ${formatTime(d)}`;
}

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "numeric", hourCycle: "h23" }).format(now));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "Priya Sharma <priya@x.com>" -> "Priya Sharma" */
export function senderName(from: string) {
  const name = from.replace(/<.*>/, "").replace(/"/g, "").trim();
  return name || from.replace(/[<>]/g, "").trim();
}

export function initials(name: string) {
  const parts = name.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function durationLabel(start: Date, end: Date) {
  const mins = Math.round((end.getTime() - start.getTime()) / 60000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** Split a Gemini summary paragraph into sentences for a bullet list. */
export function sentences(text: string) {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter(Boolean);
}
