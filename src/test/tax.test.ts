import { describe, it, expect } from "vitest";
import { computeSummary, progressiveTax, validateAmount, toAmount } from "@/lib/tax";

const base = { monthlySalary: "", bonus: "", otherIncome: "", selectedDeductions: [] as string[], deductionAmounts: {} as Record<string, string>, taxYear: "2568" };
const run = (o: Record<string, unknown>) => computeSummary({ ...base, ...o } as never);

describe("tax brackets (RD 2568)", () => {
  it.each([[150000, 0], [150001, 0.05], [300000, 7500], [500000, 27500], [750000, 65000], [1000000, 115000], [2000000, 365000], [5000000, 1265000], [5000001, 1265000.35]])(
    "net %i -> %d", (n, t) => expect(progressiveTax(n).total).toBeCloseTo(t, 2));
});

describe("tax cases", () => {
  it("T1 salary 420k/yr", () => { const r = run({ monthlySalary: "420000" }); expect(r.taxableIncome).toBe(260000); expect(r.estimatedTax).toBe(5500); });
  it("T2 salary 240k/yr", () => expect(run({ monthlySalary: "240000" }).estimatedTax).toBe(0));
  it("T3 salary 144k/yr", () => { const r = run({ monthlySalary: "144000" }); expect(r.salaryExpense).toBe(72000); expect(r.taxableIncome).toBe(12000); });
  it("T4 salary + freelance share one 100k cap", () => { const r = run({ monthlySalary: "600000", otherIncome: "300000", otherIncomeType: "40_2" }); expect(r.taxableIncome).toBe(740000); expect(r.estimatedTax).toBe(63500); });
  it("T5 freelance 1.2M", () => expect(run({ otherIncome: "1200000", otherIncomeType: "40_2" }).estimatedTax).toBe(125000));
  it("T6 actual cost: 0.5% method wins", () => { const r = run({ otherIncome: "1500000", otherIncomeType: "actual", otherIncomeActualCost: "1300000" }); expect(r.taxByBrackets).toBe(0); expect(r.estimatedTax).toBe(7500); expect(r.method).toBe("alt-0.5%"); });
  it("T7 0.5% not above 5,000 -> normal method", () => { const r = run({ otherIncome: "900000", otherIncomeType: "40_2" }); expect(r.estimatedTax).toBe(63500); expect(r.method).toBe("progressive"); });
  it("T8 rent 30%", () => { const r = run({ otherIncome: "360000", otherIncomeType: "40_5_building" }); expect(r.taxableIncome).toBe(192000); expect(r.estimatedTax).toBe(2100); });
  it("T9 doctor 60%", () => { const r = run({ otherIncome: "1000000", otherIncomeType: "40_6_medical" }); expect(r.taxableIncome).toBe(340000); expect(r.estimatedTax).toBe(11500); });
  it("T10 lawyer 30%", () => expect(run({ otherIncome: "1000000", otherIncomeType: "40_6_other" }).estimatedTax).toBe(48500));
  it("T11 contractor 60%", () => expect(run({ otherIncome: "2000000", otherIncomeType: "40_7" }).estimatedTax).toBe(63500));
  it("T12 seller 60%", () => expect(run({ otherIncome: "800000", otherIncomeType: "40_8_flat60" }).estimatedTax).toBe(5500));
  it("T13 40(1)+40(2) combined cap", () => { const r = run({ bonus: "80000", otherIncome: "120000", otherIncomeType: "40_2" }); expect(r.salaryExpense).toBe(100000); expect(r.taxableIncome).toBe(40000); });
  it("T14 withholding -> refund 500", () => expect(run({ monthlySalary: "420000", withheldTax: "6000" }).balance).toBe(-500));
  it("T15 deductions exceed income", () => expect(run({ monthlySalary: "240000", selectedDeductions: ["ประกันสังคม"], deductionAmounts: { ประกันสังคม: "500000" } }).taxableIncome).toBe(0));
  it("personal allowance is automatic", () => expect(run({ monthlySalary: "420000" }).deductionTotal).toBe(60000));
  it("personal allowance not double counted", () => expect(run({ monthlySalary: "420000", selectedDeductions: ["ค่าลดหย่อนส่วนตัว"], deductionAmounts: { ค่าลดหย่อนส่วนตัว: "60000" } }).deductionTotal).toBe(60000));
  it("V10 life insurance capped", () => expect(run({ monthlySalary: "420000", selectedDeductions: ["ประกันชีวิต"], deductionAmounts: { ประกันชีวิต: "150000" } }).deductionTotal).toBe(160000));
  it("V11 year 2569 flagged as estimate", () => { const r = run({ monthlySalary: "420000", taxYear: "2569" }); expect(r.estimateOnly).toBe(true); expect(r.notes.length).toBeGreaterThan(0); });
});

describe("input validation", () => {
  it.each(["abc", "1e5", "0x10", "-5", "1000.555", "100000001", "1,00"])("rejects %s", (v) => expect(validateAmount(v)).not.toBeNull());
  it.each(["", "0", "1000", "1,000", "1,234,567.50", "12.5"])("accepts %s", (v) => expect(validateAmount(v)).toBeNull());
  it("toAmount parses commas", () => expect(toAmount("1,000")).toBe(1000));
  it("V12 missing tax year is blocked, not silently computed", () => { const r = computeSummary({ monthlySalary: "420000", bonus: "0", otherIncome: "0", selectedDeductions: [], deductionAmounts: {} }); expect(r.yearBlocked).toBe(true); expect(r.estimatedTax).toBe(0); });
  it("V2 empty vs explicit zero both give zero income", () => expect(run({ monthlySalary: "0" }).annualIncome).toBe(0));
});
