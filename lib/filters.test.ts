import { describe, it, expect } from "vitest";
import { isSensitive, looksUrgent, classifyEmail } from "./filters";

describe("isSensitive", () => {
  it("flags OTP emails", () => {
    expect(isSensitive("Amazon", "Your OTP is 482913")).toBe(true);
  });

  it("flags credit card statements", () => {
    expect(isSensitive("HDFC Bank", "Credit card statement for December")).toBe(true);
  });

  it("flags UPI payment alerts", () => {
    expect(isSensitive("Paytm", "UPI payment of Rs 500 successful")).toBe(true);
  });

  it("does not flag a normal email", () => {
    expect(isSensitive("Priya", "Lunch on Friday?")).toBe(false);
  });

  it("does not match words hidden inside other words", () => {
    expect(isSensitive("Capgemini Careers", "New job alert")).toBe(false);
  });

  it("still matches plurals", () => {
    expect(isSensitive("Airtel", "Your bills are ready")).toBe(true);
  });
});

describe("looksUrgent", () => {
  it("spots a deadline in the preview text", () => {
    expect(looksUrgent("Report", "Please submit the report by tomorrow 9 AM")).toBe(true);
  });

  it("ignores a normal promo", () => {
    expect(looksUrgent("Become a pro at your aptitude skills", "Practice now")).toBe(false);
  });
});

describe("classifyEmail", () => {
  const base = { id: "1", date: "", isNewsletter: false, labels: [] as string[], snippet: "" };

  it("a bank newsletter is still a bill", () => {
    expect(
      classifyEmail({ ...base, from: "SBI Bank", subject: "Monthly news", isNewsletter: true })
    ).toBe("bill");
  });

  it("a login verification code is skipped, not a bill", () => {
    expect(
      classifyEmail({ ...base, from: "GitHub <noreply@github.com>", subject: "[GitHub] Sudo email verification code", labels: ["IMPORTANT"] })
    ).toBe("skipped");
  });

  it("a credit card statement is still a bill", () => {
    expect(
      classifyEmail({ ...base, from: "HDFC Bank", subject: "Your credit card statement is ready" })
    ).toBe("bill");
  });

  it("a newsletter is skipped", () => {
    expect(
      classifyEmail({ ...base, from: "Medium", subject: "Top stories", isNewsletter: true })
    ).toBe("skipped");
  });

  it("an email Gmail marked IMPORTANT is important", () => {
    expect(
      classifyEmail({ ...base, from: "Priya", subject: "Lunch on Friday?", labels: ["INBOX", "IMPORTANT"] })
    ).toBe("important");
  });

  it("an email Gmail did not mark is skipped", () => {
    expect(
      classifyEmail({ ...base, from: "Naukri", subject: "Become a pro at your aptitude skills" })
    ).toBe("skipped");
  });

  it("a deadline email is important even if Gmail missed it", () => {
    expect(
      classifyEmail({ ...base, from: "College Office", subject: "Report", snippet: "Submission deadline is tomorrow 9 AM" })
    ).toBe("important");
  });

  it("a newsletter with urgent words is still skipped", () => {
    expect(
      classifyEmail({ ...base, from: "Shop", subject: "Sale ends today", isNewsletter: true })
    ).toBe("skipped");
  });
});

describe("classifyEmail with rules", () => {
  const base = { id: "1", date: "", isNewsletter: false, labels: [] as string[], snippet: "" };

  it("mutes a muted sender", () => {
    const rules = [{ sender: "noisy@shop.com", action: "mute" as const }];
    expect(
      classifyEmail({ ...base, from: "Shop <noisy@shop.com>", subject: "Hello", labels: ["IMPORTANT"] }, rules)
    ).toBe("skipped");
  });

  it("privacy wins over an important rule", () => {
    const rules = [{ sender: "alerts@bank.com", action: "important" as const }];
    expect(
      classifyEmail({ ...base, from: "alerts@bank.com", subject: "Your credit card statement" }, rules)
    ).toBe("bill");
  });

  it("a one-time code is filtered out even with an important rule", () => {
    const rules = [{ sender: "alerts@bank.com", action: "important" as const }];
    expect(
      classifyEmail({ ...base, from: "alerts@bank.com", subject: "Your OTP is 1234" }, rules)
    ).toBe("skipped");
  });

  it("an important rule wins even if Gmail did not mark it", () => {
    const rules = [{ sender: "test@example.com", action: "important" as const }];
    expect(
      classifyEmail({ ...base, from: "Me <test@example.com>", subject: "Hello" }, rules)
    ).toBe("important");
  });
});