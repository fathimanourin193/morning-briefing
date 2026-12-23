import { describe, it, expect } from "vitest";
import { resolveDue, formatDue, toDue } from "./due";

// Wednesday 23 Dec 2026, 5:45 PM India time
const received = new Date("2026-12-23T17:45:00+05:30");

describe("resolveDue counts from the day the email was received", () => {
  it("tomorrow 5 PM -> the next day", () => {
    expect(resolveDue("tomorrow 5 PM", received)).toBe("2026-12-24 17:00");
  });

  it("today at 4 PM -> the same day", () => {
    expect(resolveDue("today at 4 PM", received)).toBe("2026-12-23 16:00");
  });

  it("a weekday -> the next one after the email", () => {
    expect(resolveDue("Friday", received)).toBe("2026-12-25");
    expect(resolveDue("Wednesday 5 PM", received)).toBe("2026-12-30 17:00");
  });

  it("a written date", () => {
    expect(resolveDue("18 Dec", received)).toBe("2026-12-18");
    expect(resolveDue("Friday, 18 Dec", received)).toBe("2026-12-18");
    expect(resolveDue("Dec 31", received)).toBe("2026-12-31");
  });

  it("a date early next year", () => {
    expect(resolveDue("5 Jan", received)).toBe("2027-01-05");
  });

  it("day/month numbers", () => {
    expect(resolveDue("28/12", received)).toBe("2026-12-28");
  });

  it("10:30 a.m. with no day -> the day it was received", () => {
    expect(resolveDue("10:30 a.m.", received)).toBe("2026-12-23 10:30");
  });

  it("null when it can't be pinned to a day", () => {
    expect(resolveDue("next week", received)).toBeNull();
    expect(resolveDue(null, received)).toBeNull();
  });
});

describe("formatDue", () => {
  const now = new Date("2026-12-24T08:00:00+05:30");

  it("today and tomorrow", () => {
    expect(formatDue("2026-12-24 10:30", now)).toBe("Today, 10:30 AM");
    expect(formatDue("2026-12-25 17:00", now)).toBe("Tomorrow, 5 PM");
    expect(formatDue("2026-12-23 16:00", now)).toBe("Yesterday, 4 PM");
  });

  it("other days", () => {
    expect(formatDue("2026-12-30 17:00", now)).toBe("Wed 30 Dec, 5 PM");
    expect(formatDue("2026-12-18", now)).toBe("Fri 18 Dec");
    expect(formatDue("2026-12-24 00:15", now)).toBe("Today, 12:15 AM");
  });

  it("keeps text it can't read", () => {
    expect(formatDue("next week", now)).toBe("next week");
    expect(formatDue(null, now)).toBeNull();
  });
});

describe("toDue", () => {
  it("writes a moment in India time", () => {
    expect(toDue(new Date("2026-12-24T00:00:00Z"))).toBe("2026-12-24 05:30");
    expect(toDue(new Date("2026-12-23T20:00:00Z"), false)).toBe("2026-12-24");
  });
});
