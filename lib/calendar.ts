import { getCalendarClient } from "@/lib/google";

export type CalendarEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location: string | null;
  meetLink: string | null;
};
export function todayInIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function toDate(t?: { dateTime?: string | null; date?: string | null } | null): Date {
  if (t?.dateTime) return new Date(t.dateTime);
  return new Date(`${t?.date}T00:00:00+05:30`);
}

export async function fetchTodayEvents(): Promise<CalendarEvent[]> {
  const calendar = await getCalendarClient();
  const day = todayInIST();
  
  const res = await calendar.events.list({
    calendarId: "primary",
    timeMin: new Date(`${day}T00:00:00+05:30`).toISOString(),
    timeMax: new Date(`${day}T23:59:59+05:30`).toISOString(),
    singleEvents: true,
    orderBy: "startTime",
  });

  return (res.data.items ?? []).map((e) => ({
    id: e.id!,
    title: e.summary ?? "(No title)",
    start: toDate(e.start),
    end: toDate(e.end),
    allDay: !e.start?.dateTime,
    location: e.location ?? null,
    meetLink: e.hangoutLink ?? null,
  }));
}