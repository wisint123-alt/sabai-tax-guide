// Expected amounts hand-derived from the RD PND.90 2568 guide: child 30,000 each;
// own child #2+ born 2561 or later +30,000; adopted counted only within 3 children; parents 30,000 each (max 4).
// Not yet reviewed by a qualified Thai tax reviewer.
import { describe, it, expect } from "vitest";
import { evaluateChildren, parentsAmount, type Child } from "@/lib/deductions";
import { computeSummary } from "@/lib/tax";
import { getRules } from "@/lib/tax-rules";

const v = getRules("2568").v;
let n = 0;
const kid = (o: Partial<Child>): Child => ({ id: `k${n++}`, relation: "own", birthYear: "2555", studying: "", lowIncome: "yes", supported: "yes", ...o });
const ev = (cs: Child[]) => evaluateChildren(cs, "2568", v);

describe("children", () => {
  it("one minor own child -> 30,000", () => expect(ev([kid({})]).total).toBe(30000));
  it("2nd own child born 2561 -> 30,000 + 60,000", () => expect(ev([kid({ birthYear: "2555" }), kid({ birthYear: "2561" })]).total).toBe(90000));
  it("2nd own child born 2560 -> no extra", () => expect(ev([kid({ birthYear: "2555" }), kid({ birthYear: "2560" })]).total).toBe(60000));
  it("first child born 2562 gets no extra even if entered second", () => expect(ev([kid({ birthYear: "2563" }), kid({ birthYear: "2562" })]).total).toBe(90000));
  it("ineligible older child still counts in birth order", () => {
    const r = ev([kid({ birthYear: "2530" }), kid({ birthYear: "2562" })]); // age 38 -> ineligible
    expect(r.results[0]?.status).toBe("ineligible"); expect(r.total).toBe(60000);
  });
  it("age 22 studying -> eligible; not studying -> ineligible; unsure -> pending", () => {
    expect(ev([kid({ birthYear: "2546", studying: "yes" })]).total).toBe(30000);
    expect(ev([kid({ birthYear: "2546", studying: "no" })]).results[0]?.status).toBe("ineligible");
    expect(ev([kid({ birthYear: "2546", studying: "unsure" })]).results[0]?.status).toBe("pending");
  });
  it("age 26 -> ineligible", () => expect(ev([kid({ birthYear: "2542", studying: "yes" })]).results[0]?.status).toBe("ineligible"));
  it("prior-year income >= 30,000 -> ineligible", () => expect(ev([kid({ lowIncome: "no" })]).total).toBe(0));
  it("missing birth year -> pending, no amount", () => { const r = ev([kid({ birthYear: "" })]); expect(r.results[0]?.status).toBe("pending"); expect(r.total).toBe(0); });
  it("adopted child: base only, and not counted beyond 3 children", () => {
    expect(ev([kid({ birthYear: "2555" }), kid({ relation: "adopted", birthYear: "2562" })]).total).toBe(60000);
    expect(ev([kid({ birthYear: "2550" }), kid({ birthYear: "2552" }), kid({ birthYear: "2554" }), kid({ relation: "adopted" })]).results[3]?.status).toBe("ineligible");
  });
});

describe("parents", () => {
  it("2 parents -> 60,000; 4 -> 120,000; 5 capped at 4", () => { expect(parentsAmount("2", v)).toBe(60000); expect(parentsAmount("4", v)).toBe(120000); expect(parentsAmount("5", v)).toBe(120000); });
});

describe("calculator uses computed family amounts", () => {
  const base = { monthlySalary: "420000", bonus: "", otherIncome: "", deductionAmounts: { บุตร: "999999" }, taxYear: "2568" };
  it("typed child amount is ignored; computed 30,000 is used", () => {
    const r = computeSummary({ ...base, selectedDeductions: ["บุตร"], deductionFacts: {}, children: [kid({})] });
    expect(r.deductionTotal).toBe(90000); expect(r.deductionStatus["บุตร"]).toBe("counted");
  });
  it("pending child is not counted", () => {
    const r = computeSummary({ ...base, selectedDeductions: ["บุตร"], deductionFacts: {}, children: [kid({ supported: "unsure" })] });
    expect(r.deductionTotal).toBe(60000); expect(r.deductionStatus["บุตร"]).toBe("pending");
  });
});

import { computeSummary as cs2 } from "@/lib/tax";
describe("disability deduction", () => {
  it("is never counted while its limit is unverified", () => {
    const n = "อุปการะผู้พิการหรือทุพพลภาพ";
    const r = cs2({ taxYear: "2568", monthlySalary: "420000", bonus: "0", otherIncome: "0", selectedDeductions: [n], deductionAmounts: { [n]: "60000" }, deductionFacts: { [n]: { card: "yes", inc: "yes", care: "yes" } } });
    expect(r.deductionStatus[n]).toBe("pending");
    expect(r.deductionTotal).toBe(60000);
  });
});
