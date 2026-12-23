// Due dates for to-do items.
// Stored as "YYYY-MM-DD" or "YYYY-MM-DD HH:mm" (India time); shown as "Today, 10:30 AM" or "Wed 16 Dec, 5 PM".

const IST = "Asia/Kolkata";
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const STORED = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/;

/** A plain calendar day, held at UTC midnight so adding days never trips over time zones. */
type Day = Date;

function istDay(d: Date): Day {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: IST }).format(d);
  return new Date(`${ymd}T00:00:00Z`);
}

function addDays(day: Day, n: number): Day {
  return new Date(day.getTime() + n * 86_400_000);
}

function ymd(day: Day): string {
  return day.toISOString().slice(0, 10);
}

/** "2026-12-24 17:00" for a moment in time (India time). */
export function toDue(d: Date, withTime = true): string {
  if (!withTime) return ymd(istDay(d));
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: IST,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

function parseTime(phrase: string): string | null {
  const m = phrase.match(/(\d{1,2})(?::(\d{2}))?\s?(am|pm|a\.m\.|p\.m\.)/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase().startsWith("p")) h += 12;
  return `${String(h).padStart(2, "0")}:${m[2] ?? "00"}`;
}

function monthIndex(word: string): number {
  return MONTHS.indexOf(word.slice(0, 3).toLowerCase());
}

/** A date written without a year: pick the one closest after the email was received. */
function withYear(received: Day, month: number, date: number, year?: number): Day | null {
  if (month < 0 || date < 1 || date > 31) return null;
  if (year) return new Date(Date.UTC(year < 100 ? 2000 + year : year, month, date));
  const y = received.getUTCFullYear();
  const d = new Date(Date.UTC(y, month, date));
  return d.getTime() < addDays(received, -30).getTime() ? new Date(Date.UTC(y + 1, month, date)) : d;
}

function parseDay(phrase: string, received: Day): Day | null {
  const p = phrase.toLowerCase();
  let m: RegExpMatchArray | null;

  if ((m = p.match(/\b(\d{1,2})(?:st|nd|rd|th)? ([a-z]{3,})(?:,? (\d{4}))?/)) && monthIndex(m[2]) >= 0)
    return withYear(received, monthIndex(m[2]), Number(m[1]), m[3] ? Number(m[3]) : undefined);
  if ((m = p.match(/\b([a-z]{3,}) (\d{1,2})(?:st|nd|rd|th)?(?:,? (\d{4}))?/)) && monthIndex(m[1]) >= 0)
    return withYear(received, monthIndex(m[1]), Number(m[2]), m[3] ? Number(m[3]) : undefined);
  // India writes day/month: 18/12 or 18-12-2026
  if ((m = p.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/)))
    return withYear(received, Number(m[2]) - 1, Number(m[1]), m[3] ? Number(m[3]) : undefined);

  if (/\btomorrow\b/.test(p)) return addDays(received, 1);
  if (/\b(today|tonight|this (morning|afternoon|evening)|eod|end of (the )?day)\b/.test(p)) return received;

  if ((m = p.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/))) {
    const ahead = (WEEKDAYS.indexOf(m[1]) - received.getUTCDay() + 7) % 7 || 7;
    return addDays(received, ahead);
  }
  return null;
}

/**
 * Turns a phrase from an email ("tomorrow 5 PM", "Friday", "18 Dec") into "YYYY-MM-DD[ HH:mm]",
 * counting from the day the email was received. Null if it can't be pinned to a day.
 */
export function resolveDue(phrase: string | null, receivedAt: Date): string | null {
  if (!phrase) return null;
  const received = istDay(receivedAt);
  const time = parseTime(phrase);
  const day = parseDay(phrase, received) ?? (time ? received : null);
  if (!day) return null;
  return time ? `${ymd(day)} ${time}` : ymd(day);
}

/** "Today, 10:30 AM", "Tomorrow, 5 PM", "Wed 16 Dec, 5 PM", "Fri 18 Dec". Other text is shown as it is. */
export function formatDue(due: string | null, now = new Date()): string | null {
  if (!due) return null;
  const m = due.trim().match(STORED);
  if (!m) return due;

  const day = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  const diff = Math.round((day.getTime() - istDay(now).getTime()) / 86_400_000);
  const dayLabel =
    diff === 0
      ? "Today"
      : diff === 1
        ? "Tomorrow"
        : diff === -1
          ? "Yesterday"
          : new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" })
              .format(day)
              .replace(",", "");
  if (!m[4]) return dayLabel;

  const h = Number(m[4]);
  const time = `${h % 12 || 12}${m[5] === "00" ? "" : `:${m[5]}`} ${h < 12 ? "AM" : "PM"}`;
  return `${dayLabel}, ${time}`;
}
