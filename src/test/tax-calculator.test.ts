// Expected values are hand-computed from the RD 2568 bracket table (0/5/10/15/20/25/30/35%)
// and the 50%/100,000 salary expense + 60,000 personal allowance in the RD 2568 guide.
// They are NOT reviewed by a qualified Thai tax reviewer yet.
import { describe, it, expect } from "vitest";
import { computeSummary } from "@/lib/tax";

const base = { monthlySalary: "", bonus: "", otherIncome: "", selectedDeductions: [] as string[], deductionAmounts: {} as Record<string, string>, taxYear: "2568" };
const run = (o: Record<string, unknown>) => computeSummary({ ...base, ...o } as never);

describe("tax year must be explicit", () => {
  it("unknown year 2567 is blocked", () => { const r = run({ monthlySalary: "420000", taxYear: "2567" }); expect(r.yearBlocked).toBe(true); expect(r.estimatedTax).toBe(0); });
  it("empty year is blocked", () => expect(run({ monthlySalary: "420000", taxYear: "" }).yearBlocked).toBe(true));
});

describe("bracket steps", () => {
  // 1,000,000/yr salary: 1,000,000 - 100,000 - 60,000 = 840,000 net
  // 0 + 7,500 + 20,000 + 37,500 + 18,000 (90,000 x 20%) = 83,000
  it("C1 net 840,000 -> 83,000 with 5 bracket rows", () => {
    const r = run({ monthlySalary: "", bonus: "1000000" });
    expect(r.taxableIncome).toBe(840000); expect(r.estimatedTax).toBe(83000);
    expect(r.bracketRows.map((x) => x.tax)).toEqual([0, 7500, 20000, 37500, 18000]);
  });
});

describe("withholding", () => {
  it("C2 withheld less than tax -> pay 3,500 more", () => expect(run({ monthlySalary: "420000", withheldTax: "2000" }).balance).toBe(3500));
  it("C3 withheld equals tax -> 0", () => expect(run({ monthlySalary: "420000", withheldTax: "5500" }).balance).toBe(0));
});

describe("mixed income + deduction", () => {
  // salary 600,000 + 40(5) rent 120,000 (30% flat = 36,000); expenses 100,000 + 36,000
  // net = 720,000 - 136,000 - 60,000 - social security 9,000 = 515,000
  // tax = 7,500 + 20,000 + 2,250 (15,000 x 15%) = 29,750
  it("C4 salary + rent + social security", () => {
    const r = run({ monthlySalary: "600000", otherIncome: "120000", otherIncomeType: "40_5_building", selectedDeductions: ["ประกันสังคม"], deductionAmounts: { ประกันสังคม: "9000" } });
    expect(r.taxableIncome).toBe(515000); expect(r.estimatedTax).toBe(29750);
  });
});

describe("unsafe inputs", () => {
  it("negative input flags error", () => expect(run({ monthlySalary: "-1" }).hasErrors).toBe(true));
  it("text input flags error", () => expect(run({ bonus: "abc" }).hasErrors).toBe(true));
  it("decimals accepted: 12.50/year", () => expect(run({ monthlySalary: "12.50" }).annualIncome).toBe(12.5));
  it("100,000,000 is accepted, above is rejected", () => { expect(run({ bonus: "100000000" }).hasErrors).toBe(false); expect(run({ bonus: "100000001" }).hasErrors).toBe(true); });
});
