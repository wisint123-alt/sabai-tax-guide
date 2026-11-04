import { describe, it, expect } from "vitest";
import { computeSummary } from "@/lib/tax";
import { DEDUCTION_GROUPS, DEDUCTION_ITEMS, INCOME_CATEGORIES, getRules, resolveSource, RULESETS } from "@/lib/tax-rules";

const base = { monthlySalary: "", bonus: "", otherIncome: "", selectedDeductions: [] as string[], deductionAmounts: {} as Record<string, string>, taxYear: "2568" };
const run = (o: Record<string, unknown>) => computeSummary({ ...base, ...o } as never);
const src = (category: string, answers: Record<string, string>, gross: string, extra: Record<string, string> = {}) => ({ id: category + gross, category, answers, gross, actualCost: "", withheld: "", ...extra });

describe("rule records", () => {
  it("2568 rules are verified and carry source, review date", () => {
    const r = getRules("2568");
    expect(r.allVerified).toBe(true);
    expect(RULESETS["2568"]!.every((x) => x.sourceUrl.startsWith("https://www.rd.go.th/") && !!x.lastReviewed && x.taxYear === "2568")).toBe(true);
  });
  it("no effective date is invented", () => expect(RULESETS["2568"]!.every((x) => x.effectiveDate === undefined)).toBe(true));
  it("2569 rules are pending", () => { const r = getRules("2569"); expect(r.allVerified).toBe(false); expect(r.pending).toBe(r.records.length); });
  it("unknown year falls back and is pending", () => { const r = getRules("2575"); expect(r.fallback).toBe(true); expect(r.allVerified).toBe(false); expect(r.year).toBe("2568"); });
  it("every deduction item is in a defined group with facts and evidence", () => {
    const ids = DEDUCTION_GROUPS.map((g) => g.id);
    for (const i of DEDUCTION_ITEMS) {
      expect(ids.includes(i.group)).toBe(true);
      if (!i.auto) { expect(i.facts.length > 0).toBe(true); expect(i.evidence.length > 0).toBe(true); expect(i.conditionsStatus).toBe("pending"); }
    }
  });
  it("all 8 income sections exist", () => expect(INCOME_CATEGORIES.map((c) => c.section).join(",")).toBe("40(1),40(2),40(3),40(4),40(5),40(6),40(7),40(8)"));
});

describe("income classification asks instead of guessing", () => {
  it("unanswered -> ask", () => { const r = resolveSource("40_2", {}); expect(r.status).toBe("ask"); expect(r.key).toBeNull(); });
  it("40(2) job -> ok", () => expect(resolveSource("40_2", { kind: "job" }).key).toBe("40_2"));
  it("40(2) professional -> redirect to 40(6)", () => { const r = resolveSource("40_2", { kind: "prof" }); expect(r.status).toBe("redirect"); expect(r.redirect).toBe("40_6"); });
  it("unsure -> unsure, no key", () => { const r = resolveSource("40_8", { kind: "unsure" }); expect(r.status).toBe("unsure"); expect(r.key).toBeNull(); });
  it("40(6) medical needs a mode answer", () => { expect(resolveSource("40_6", { kind: "medical" }).status).toBe("ask"); expect(resolveSource("40_6", { kind: "medical", mode: "flat" }).key).toBe("40_6_medical"); expect(resolveSource("40_6", { kind: "medical", mode: "actual" }).key).toBe("actual"); });
  it("40(8) other business cannot use flat rate", () => { expect(resolveSource("40_8", { kind: "other", mode: "flat" }).status).toBe("unsure"); expect(resolveSource("40_8", { kind: "other", mode: "actual" }).key).toBe("actual"); });
  it("40(4) not merged -> excluded", () => expect(resolveSource("40_4", { kind: "int", merge: "no" }).excluded).toBe(true));
});

describe("engine with questionnaire sources", () => {
  it("S1 salary + rent + doctor", () => {
    const r = run({ monthlySalary: "600000", incomeSources: [src("40_5", { kind: "building", mode: "flat" }, "360000"), src("40_6", { kind: "medical", mode: "flat" }, "1000000")] });
    expect(r.salaryExpense).toBe(808000); expect(r.taxableIncome).toBe(1092000); expect(r.estimatedTax).toBe(138000);
  });
  it("S2 unclassified income counted without expense and flagged", () => {
    const r = run({ incomeSources: [src("40_8", { kind: "unsure" }, "500000")] });
    expect(r.taxableIncome).toBe(440000); expect(r.estimatedTax).toBe(21500); expect(r.needsReview).toBe(true); expect(r.unclassifiedIncome.length).toBe(1);
  });
  it("S3 withholding from salary and sources add up", () => {
    const r = run({ monthlySalary: "420000", withheldTax: "3000", incomeSources: [src("40_2", { kind: "job" }, "100000", { withheld: "3000" })] });
    expect(r.withheldTax).toBe(6000);
  });
  it("S4 excluded 40(4) is not counted", () => expect(run({ incomeSources: [src("40_4", { kind: "int", merge: "no" }, "50000")] }).annualIncome).toBe(0));
  it("S5 empty sources fall back to legacy other income", () => expect(run({ otherIncome: "300000", incomeSources: [] }).annualIncome).toBe(300000));
  it("S6 actual cost source", () => {
    const r = run({ incomeSources: [{ ...src("40_8", { kind: "other", mode: "actual" }, "1500000"), actualCost: "1300000" }] });
    expect(r.estimatedTax).toBe(7500);
  });
  it("S7 bad source amount blocks calculation", () => expect(run({ incomeSources: [src("40_2", { kind: "job" }, "abc")] }).hasErrors).toBe(true));
});

describe("deductions require confirmed eligibility", () => {
  const sel = { selectedDeductions: ["ประกันชีวิต"], deductionAmounts: { ประกันชีวิต: "50000" } };
  const yes = { paid: "yes", term: "yes", rider: "yes", notify: "yes" };
  it("D1 unanswered -> not counted, shown as pending", () => { const r = run({ monthlySalary: "420000", ...sel, deductionFacts: {} }); expect(r.deductionTotal).toBe(60000); expect(r.deductionStatus["ประกันชีวิต"]).toBe("pending"); expect(r.pendingDeductionPotential).toBe(50000); });
  it("D2 all yes -> counted", () => expect(run({ monthlySalary: "420000", ...sel, deductionFacts: { ประกันชีวิต: yes } }).deductionTotal).toBe(110000));
  it("D3 one unsure -> not counted", () => { const r = run({ monthlySalary: "420000", ...sel, deductionFacts: { ประกันชีวิต: { paid: "yes", term: "unsure", rider: "yes", notify: "yes" } } }); expect(r.deductionTotal).toBe(60000); expect(r.deductionStatus["ประกันชีวิต"]).toBe("pending"); });
  it("D4 one no -> ineligible, no potential", () => { const r = run({ monthlySalary: "420000", ...sel, deductionFacts: { ประกันชีวิต: { paid: "no", term: "yes", rider: "yes", notify: "yes" } } }); expect(r.deductionStatus["ประกันชีวิต"]).toBe("ineligible"); expect(r.pendingDeductionPotential).toBe(0); });
  it("D5 cap still applies after confirmation", () => expect(run({ monthlySalary: "420000", selectedDeductions: ["ประกันชีวิต"], deductionAmounts: { ประกันชีวิต: "150000" }, deductionFacts: { ประกันชีวิต: yes } }).deductionTotal).toBe(160000));
  it("D6 personal allowance needs no facts", () => expect(run({ monthlySalary: "420000", deductionFacts: {} }).deductionTotal).toBe(60000));
  it("D7 donation counted only when confirmed", () => {
    const o = { monthlySalary: "420000", selectedDeductions: ["เงินบริจาค"], deductionAmounts: { เงินบริจาค: "10000" } };
    expect(run({ ...o, deductionFacts: {} }).deductionTotal).toBe(60000);
    expect(run({ ...o, deductionFacts: { เงินบริจาค: { valid: "yes", self: "yes" } } }).deductionTotal).toBe(70000);
  });
  it("D8 year 2569 marks result as estimate", () => expect(run({ monthlySalary: "420000", taxYear: "2569" }).needsReview).toBe(true));
});

describe("conditions follow the RD 2568 instruction", () => {
  const sel = (name: string, amt: string) => ({ monthlySalary: "420000", selectedDeductions: [name], deductionAmounts: { [name]: amt } });
  it("C1 parents need the legitimate-child condition", () => {
    const four = { age: "yes", inc: "yes", care: "yes" };
    expect(run({ ...sel("บิดามารดา", "60000"), deductionFacts: { บิดามารดา: four } }).deductionStatus["บิดามารดา"]).toBe("pending");
    expect(run({ ...sel("บิดามารดา", "60000"), deductionFacts: { บิดามารดา: { ...four, legal: "yes", count: "2" } } }).deductionTotal).toBe(120000); // 60,000 personal + 2 parents x 30,000
  });
  it("C2 parents' health insurance has its own conditions, capped at 15,000", () => {
    const f3 = { inc: "yes", legal: "yes", paid: "yes" };
    const r = run({ ...sel("ประกันสุขภาพบิดามารดา", "20000"), deductionFacts: { ประกันสุขภาพบิดามารดา: f3 } });
    expect(r.deductionTotal).toBe(75000);
    expect(run({ ...sel("ประกันสุขภาพบิดามารดา", "20000"), deductionFacts: { ประกันสุขภาพบิดามารดา: { inc: "yes", paid: "yes" } } }).deductionStatus["ประกันสุขภาพบิดามารดา"]).toBe("pending");
  });
  it("C3 child needs prior-year income fact", () => {
    const k = { kind: "yes", age: "yes" };
    expect(run({ ...sel("บุตร", "30000"), deductionFacts: { บุตร: k } }).deductionStatus["บุตร"]).toBe("pending");
    const child = { id: "a", relation: "own", birthYear: "2560", studying: "", lowIncome: "yes", supported: "yes" };
    expect(run({ ...sel("บุตร", "30000"), deductionFacts: { บุตร: k }, children: [{ ...child, lowIncome: "unsure" }] }).deductionStatus["บุตร"]).toBe("pending");
    expect(run({ ...sel("บุตร", "30000"), deductionFacts: { บุตร: k }, children: [child] }).deductionTotal).toBe(90000);
  });
  it("C4 donation counted at actual amount with a note about 2x", () => {
    const r = run({ ...sel("เงินบริจาค", "10000"), deductionFacts: { เงินบริจาค: { valid: "yes", self: "yes" } } });
    expect(r.deductionTotal).toBe(70000);
    expect(r.notes.some((n: string) => n.includes("2 เท่า"))).toBe(true);
  });
  it("C5 home loan needs all four conditions", () => {
    expect(run({ ...sel("ดอกเบี้ยเงินกู้บ้าน", "50000"), deductionFacts: { ดอกเบี้ยเงินกู้บ้าน: { lender: "yes", mortgage: "yes", live: "yes" } } }).deductionTotal).toBe(60000);
    expect(run({ ...sel("ดอกเบี้ยเงินกู้บ้าน", "50000"), deductionFacts: { ดอกเบี้ยเงินกู้บ้าน: { lender: "yes", mortgage: "yes", live: "yes", paid: "yes" } } }).deductionTotal).toBe(110000);
  });
});
