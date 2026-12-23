import { describe, it, expect } from "vitest";
import { keyLines, rulePriority, ruleTask } from "./key-lines";

describe("keyLines", () => {
  it("returns null for an empty body", () => {
    expect(keyLines(null)).toBeNull();
    expect(keyLines("   ")).toBeNull();
  });

  it("picks the request with a deadline and bolds the date", () => {
    const body = `Hi Fathima,

Hope you are doing well.

I went through the draft last night and it looks good overall.
Please send the final Q4 numbers by Wednesday 5 PM so I can add them to the deck.

Thanks,
Priya`;
    const r = keyLines(body)!;
    expect(r.text).toContain("Please send the final Q4 numbers by Wednesday 5 PM");
    expect(r.text).not.toContain("Hope you are doing well");
    expect(r.text).not.toContain("Priya");
    expect(r.highlight).toBe("Wednesday 5 PM");
  });

  it("keeps at most two sentences, in their original order", () => {
    const body =
      "The meeting is moved to today at 4 PM. Can you bring the sprint notes? Rahul will join late. Please book the room.";
    const r = keyLines(body)!;
    expect(r.text).toBe("The meeting is moved to today at 4 PM. Can you bring the sprint notes?");
    expect(r.highlight).toBe("today at 4 PM");
  });

  it("ignores the quoted earlier email in a reply", () => {
    const body = `Sure, I can review it tomorrow morning.

On Mon, 21 Dec 2026 at 10:00, Rahul <rahul@example.com> wrote:
> Please review the pull request urgently by today.`;
    const r = keyLines(body)!;
    expect(r.text).toBe("Sure, I can review it tomorrow morning.");
    expect(r.text).not.toContain("pull request");
  });

  it("drops links", () => {
    const r = keyLines("Please fill the form at https://forms.example.com/abc before Friday.")!;
    expect(r.text).not.toContain("https://");
    expect(r.highlight).toBe("Friday");
  });

  it("reads list items as separate sentences", () => {
    const body = `Quick update for the team:
- Submit your timesheets by 18 Dec
- The office is closed on Christmas`;
    const r = keyLines(body)!;
    expect(r.text).toContain("Submit your timesheets by 18 Dec");
    expect(r.highlight).toBe("18 Dec");
  });

  it("falls back to the start of the email when nothing stands out", () => {
    const r = keyLines("The photos from the trip are in the shared folder. They came out really well.")!;
    expect(r.text).toBe("The photos from the trip are in the shared folder. They came out really well.");
    expect(r.highlight).toBeNull();
  });

  it("shortens a very long sentence", () => {
    const long = "Please review " + "the attached document carefully ".repeat(12) + "today.";
    const r = keyLines(long)!;
    expect(r.text.length).toBeLessThanOrEqual(171);
    expect(r.text.endsWith("…")).toBe(true);
  });

  it("reads a weekday with a date", () => {
    expect(keyLines("Please renew the gym membership before Friday, 18 Dec.")!.highlight).toBe("Friday, 18 Dec");
  });

  it("strips a greeting on the same line as the message", () => {
    const r = keyLines("Hi team, the interview is on Friday at 11 AM.")!;
    expect(r.text).toBe("the interview is on Friday at 11 AM.");
  });
});

describe("rulePriority", () => {
  it("is high for a deadline tomorrow", () => {
    expect(rulePriority("Report", "Please submit the report by tomorrow 9 AM.")).toBe("high");
  });

  it("is high for an urgent subject", () => {
    expect(rulePriority("URGENT: server down", "The staging server is not responding.")).toBe("high");
  });

  it("is medium for a request with a later date", () => {
    expect(rulePriority("Exam form", "Kindly fill the exam form before Friday.")).toBe("medium");
  });

  it("is low when nothing is asked", () => {
    expect(rulePriority("Trip photos", "The photos from the trip are in the shared folder.")).toBe("low");
  });
});

describe("ruleTask", () => {
  const from = "Priya Sharma <priya@example.com>";

  it("turns a request with a deadline into a task", () => {
    const t = ruleTask({
      from,
      subject: "Q4 report",
      body: "Hi Fathima,\n\nPlease send the final Q4 numbers by Wednesday 5 PM so I can add them to the deck.\n\nThanks,\nPriya",
    });
    expect(t).toEqual({ title: "Send the final Q4 numbers", priority: "medium", due: "Wednesday 5 PM", source: "email" });
  });

  it("reads 'kindly' and 'before'", () => {
    const t = ruleTask({ from: "College Office <office@college.edu>", subject: "Exam form", body: "Kindly fill the exam form before Friday." });
    expect(t?.title).toBe("Fill the exam form");
    expect(t?.due).toBe("Friday");
  });

  it("reads 'can you' questions as the action", () => {
    const t = ruleTask({ from, subject: "Team sync moved", body: "The meeting is moved to today at 4 PM. Can you bring the sprint notes?" });
    expect(t?.title).toBe("Bring the sprint notes");
    expect(t?.priority).toBe("high");
  });

  it("reads a list item that starts with a verb", () => {
    const t = ruleTask({ from, subject: "Update", body: "Quick update for the team:\n- Submit your timesheets by 18 Dec" });
    expect(t?.title).toBe("Submit your timesheets");
  });

  it("makes 'Reply to' for a plain question", () => {
    const t = ruleTask({ from: "Rahul Verma <rahul@example.com>", subject: "Lunch?", body: "Want to grab lunch next week?" });
    expect(t?.title).toBe("Reply to Rahul");
  });

  it("makes no task when nothing is asked", () => {
    expect(ruleTask({ from, subject: "Photos", body: "The photos from the trip are in the shared folder." })).toBeNull();
  });

  it("makes no task without a body", () => {
    expect(ruleTask({ from, subject: "Hi", body: null })).toBeNull();
  });
});

describe("ruleTask due dates", () => {
  it("counts 'tomorrow' from the day the email arrived", () => {
    const t = ruleTask({
      from: "College Office <office@college.edu>",
      subject: "Project report deadline",
      body: "Please submit the final project report by tomorrow 5 PM.",
      receivedAt: new Date("2026-12-23T17:45:00+05:30"),
    });
    expect(t?.due).toBe("2026-12-24 17:00");
  });
});
