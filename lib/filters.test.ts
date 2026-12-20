import { describe, it, expect } from "vitest";
import { isSensitive, classifyEmail } from "./filters";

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

describe("classifyEmail", () => {
  const base = { id: "1", date: "", isNewsletter: false };

  it("a bank newsletter is still a bill", () => {
    expect(
      classifyEmail({ ...base, from: "SBI Bank", subject: "Monthly news", isNewsletter: true })
    ).toBe("bill");
  });

  it("a newsletter is skipped", () => {
    expect(
      classifyEmail({ ...base, from: "Medium", subject: "Top stories", isNewsletter: true })
    ).toBe("skipped");
  });

  it("a normal email is important", () => {
    expect(
      classifyEmail({ ...base, from: "HR Team", subject: "Interview schedule" })
    ).toBe("important");
  });
});

describe("classifyEmail with rules", () => {
  const base = { id: "1", date: "", isNewsletter: false };

  it("mutes a muted sender", () => {
    const rules = [{ sender: "noisy@shop.com", action: "mute" as const }];
    expect(
      classifyEmail({ ...base, from: "Shop <noisy@shop.com>", subject: "Hello" }, rules)
    ).toBe("skipped");
  });

  it("privacy wins over an important rule", () => {
    const rules = [{ sender: "alerts@bank.com", action: "important" as const }];
    expect(
      classifyEmail({ ...base, from: "alerts@bank.com", subject: "Your OTP is 1234" }, rules)
    ).toBe("bill");
  });
});