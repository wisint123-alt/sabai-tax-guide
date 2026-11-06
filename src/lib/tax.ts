// Thai personal income tax engine (Sabai Tax Guide). Rule values live in ./tax-rules.ts
// (tax year, source URL, verification status, last reviewed). Brackets/limits are NOT hard-coded here.
import { RULESETS, BRACKETS_2568, DEDUCTION_ITEMS, OTHER_INCOME_TYPES, evaluateDeduction, getRules, resolveSource, INCOME_CATEGORIES, type IncomeSource } from "./tax-rules";
import { childrenStatus, parentsAmount, type Child } from "./deductions";

// RATES_VERIFIED stays false until the numbers are cross-checked with the RD calculator.
export const RATES_VERIFIED = false;
export const RULES_TAX_YEAR = "2568";
export const BRACKETS = BRACKETS_2568;
export { OTHER_INCOME_TYPES };
export const DEMO_EXPENSE_RATE = 0.5;
export const DEMO_EXPENSE_CAP = 100000;
export const PERSONAL_ALLOWANCE = 60000;

export function progressiveTax(net: number, brackets = BRACKETS) {
  let prev = 0;
  const rows: { from: number; to: number; rate: number; tax: number }[] = [];
  for (const b of brackets) {
    if (net <= prev) break;
    const top = Math.min(net, b.upTo);
    rows.push({ from: prev, to: top, rate: b.rate, tax: (top - prev) * b.rate });
    prev = b.upTo;
  }
  return { rows, total: rows.reduce((s, r) => s + r.tax, 0) };
}

export const MAX_AMOUNT = 100_000_000;
const PLAIN = /^\d+(\.\d{1,2})?$/;
const COMMA = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;

/** Returns a Thai error message, or null when the value is acceptable (empty = 0). */
export function validateAmount(raw: string | undefined | null): string | null {
  const v = String(raw ?? "").trim();
  if (v === "") return null;
  if (/^-\s*\d/.test(v)) return "จำนวนเงินต้องไม่ติดลบ";
  if (/^\d+(,\d+)*\.\d{3,}$/.test(v)) return "ทศนิยมไม่เกิน 2 ตำแหน่ง";
  if (!PLAIN.test(v) && !COMMA.test(v)) return "กรุณากรอกเป็นตัวเลขเท่านั้น";
  if (Number(v.replace(/,/g, "")) > MAX_AMOUNT) return "ตัวเลขสูงเกินไป (ไม่เกิน 100,000,000 บาท)";
  return null;
}
export function toAmount(raw: string | undefined | null): number {
  if (validateAmount(raw) !== null) return 0;
  const v = String(raw ?? "").trim().replace(/,/g, "");
  return v === "" ? 0 : Number(v);
}

export type SummaryInput = {
  monthlySalary: string; bonus: string; otherIncome: string;
  selectedDeductions: string[]; deductionAmounts: Record<string, string>;
  taxYear?: string; userType?: string;
  otherIncomeType?: string; otherIncomeActualCost?: string; // legacy single "other income"
  withheldTax?: string; // tax withheld on 40(1) salary (50 tawi)
  incomeSources?: IncomeSource[]; // questionnaire sources for 40(2)-(8); when non-empty, otherIncome is ignored
  deductionFacts?: Record<string, Record<string, string>>; // when defined, eligibility facts are enforced
  children?: Child[]; // per-child answers; with deductionFacts the child amount is computed, never typed
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
type Item = { gross: number; key: string | null; cost: number; costEmpty: boolean; withheld: number; label: string };

/** True only when the caller explicitly selected a year that has its own ruleset. */
export function isSupportedYear(y?: string) { return !!y && Object.prototype.hasOwnProperty.call(RULESETS, y); }

export function computeSummary(d: SummaryInput) {
  const r = computeCore(d);
  if (isSupportedYear(d.taxYear)) return { ...r, yearBlocked: false };
  // Never silently apply another year's rules: zero the estimate and block.
  return { ...r, yearBlocked: true, estimatedTax: 0, taxByBrackets: 0, altTax: 0, balance: 0, taxableIncome: 0, bracketRows: [], needsReview: true,
    notes: [d.taxYear ? `ยังไม่มีกฎภาษีของปี ${d.taxYear} ในระบบ จึงไม่คำนวณ` : "กรุณาเลือกปีภาษีก่อน ระบบจึงจะคำนวณ"] };
}

function computeCore(d: SummaryInput) {
  const notes: string[] = [];
  const R = getRules(d.taxYear);
  const v = R.v;
  const val = (id: string) => v[id] ?? 0;
  const useSources = !!d.incomeSources && d.incomeSources.length > 0;

  const fields = [
    d.monthlySalary, d.bonus, d.otherIncome, d.otherIncomeActualCost, d.withheldTax,
    ...d.selectedDeductions.map((n) => d.deductionAmounts[n] ?? ""),
    ...(useSources ? (d.incomeSources ?? []).flatMap((s) => [s.gross, s.actualCost, s.withheld]) : []),
  ];
  const hasErrors = fields.some((x) => validateAmount(x) !== null);

  // monthlySalary stores the YEARLY salary figure (UI collects บาท/ปี); name kept for data-model compatibility.
  const salaryIncome = toAmount(d.monthlySalary) + toAmount(d.bonus);

  // ---- Build income items for 40(2)-(8) ----
  const items: Item[] = [];
  const unclassified: string[] = [];
  if (useSources) {
    for (const s of d.incomeSources ?? []) {
      const cat = INCOME_CATEGORIES.find((c) => c.id === s.category);
      const label = cat ? `${cat.section} ${cat.title}` : s.category;
      const res = resolveSource(s.category, s.answers);
      if (res.excluded) { notes.push(`${label}: ไม่นำมารวมคำนวณตามที่คุณเลือก (ระบบยังไม่คำนวณภาษีอัตราคงที่)`); continue; }
      const ok = res.status === "ok" && !!res.key;
      if (!ok) unclassified.push(label);
      items.push({ gross: toAmount(s.gross), key: ok ? res.key : null, cost: toAmount(s.actualCost), costEmpty: String(s.actualCost ?? "").trim() === "", withheld: toAmount(s.withheld), label });
    }
  } else {
    const other = toAmount(d.otherIncome);
    if (other > 0) {
      const k = d.otherIncomeType && OTHER_INCOME_TYPES[d.otherIncomeType] ? d.otherIncomeType : "40_2";
      items.push({ gross: other, key: k, cost: toAmount(d.otherIncomeActualCost), costEmpty: String(d.otherIncomeActualCost ?? "").trim() === "", withheld: 0, label: "รายได้อื่น" });
      if (!d.otherIncomeType) notes.push("รายได้อื่นถูกนับเป็นเงินได้ 40(2) (หักเหมา 50% ร่วมกับเงินเดือน) หากเป็นเช่า ขายของ หรือวิชาชีพอิสระ ให้เลือกประเภทให้ตรง ตัวเลขจึงจะถูกต้อง");
    }
  }
  if (unclassified.length > 0) notes.push(`รอตรวจสอบ: ยังจัดประเภทรายได้ไม่ครบ (${unclassified.join(", ")}) ระบบนับรายได้แต่ยังไม่หักค่าใช้จ่าย ผลอาจสูงกว่าจริง`);

  const otherIncome = items.reduce((s, i) => s + i.gross, 0);
  const annualIncome = salaryIncome + otherIncome;

  // ---- Expenses by income type ----
  const typeOf = (i: Item) => (i.key ? OTHER_INCOME_TYPES[i.key] : undefined);
  const poolIncome = salaryIncome + items.filter((i) => typeOf(i)?.kind === "pool").reduce((s, i) => s + i.gross, 0);
  let expense = Math.min(val("pool_cap"), poolIncome * val("pool_rate"));
  for (const i of items) {
    const t = typeOf(i);
    if (!t || i.gross <= 0) continue;
    if (t.pending) notes.push(`${i.label}: รอตรวจสอบ ยังไม่รองรับการหักค่าใช้จ่ายของประเภทนี้`);
    if (t.kind === "flat") expense += i.gross * val(t.rateRule ?? "");
    if (t.kind === "actual") {
      if (i.costEmpty) notes.push(`${i.label}: เลือกค่าใช้จ่ายจริงแต่ยังไม่ได้กรอกต้นทุน ระบบจึงยังไม่หักค่าใช้จ่ายส่วนนี้`);
      if (i.cost > i.gross) notes.push(`${i.label}: ค่าใช้จ่ายจริงมากกว่ารายได้ ระบบจำกัดไม่เกินรายได้ กรุณาตรวจสอบ (กฎกรณีขาดทุนยังไม่ยืนยัน)`);
      expense += Math.min(i.cost, i.gross);
    }
  }

  // ---- Deductions ----
  const applied: Record<string, number> = {};
  const deductionStatus: Record<string, "counted" | "pending" | "ineligible"> = {};
  let pendingPotential = 0;
  const dedAmt = (n: string) => toAmount(d.deductionAmounts[n]);
  for (const n of d.selectedDeductions) {
    if (n === "ค่าลดหย่อนส่วนตัว") continue; // automatic
    const item = DEDUCTION_ITEMS.find((x) => x.name === n);
    let amt = dedAmt(n);
    // Family items: amount is computed from answers (not typed) once the questionnaire is in use.
    if (d.deductionFacts && n === "บุตร") {
      const cs = childrenStatus(d.children, d.taxYear ?? "", v);
      deductionStatus[n] = cs.status === "eligible" ? "counted" : cs.status;
      pendingPotential += cs.pendingCount * val("child");
      if (cs.status === "eligible") applied[n] = cs.amount;
      continue;
    }
    if (d.deductionFacts && n === "บิดามารดา") amt = parentsAmount(d.deductionFacts[n]?.["count"], v);
    if (d.deductionFacts && n === "คู่สมรสไม่มีเงินได้") amt = val("spouse");
    if (item?.cap) {
      const max = val(item.cap);
      if (amt > max) notes.push(`${n}: ปรับลดเหลือ ${max.toLocaleString("th-TH")} บาท (เกินเพดาน)`);
      amt = Math.min(amt, max);
    }
    let state: "counted" | "pending" | "ineligible" = "counted";
    if (d.deductionFacts) {
      const ev = evaluateDeduction(n, d.deductionFacts[n]);
      state = ev === "eligible" ? "counted" : ev === "ineligible" ? "ineligible" : "pending";
    }
    if (n === "อุปการะผู้พิการหรือทุพพลภาพ" && state === "counted") state = "pending"; // limit not yet verified: never counted
    deductionStatus[n] = state;
    if (d.deductionFacts && n === "บิดามารดา" && amt <= 0 && state === "counted") state = "pending"; // count not answered
    deductionStatus[n] = state;
    if (state === "pending") { pendingPotential += amt; continue; }
    if (state === "ineligible") continue;
    applied[n] = amt;
  }
  // life + health together
  const life = applied["ประกันชีวิต"] ?? 0;
  if (life + (applied["ประกันสุขภาพ"] ?? 0) > val("life_health_total")) {
    applied["ประกันสุขภาพ"] = Math.max(0, val("life_health_total") - life);
    notes.push("ประกันชีวิตรวมประกันสุขภาพเกินเพดาน ระบบปรับลดส่วนประกันสุขภาพ");
  }
  // retirement group
  const rmfRaw = applied["กองทุน SSF / RMF"] ?? 0;
  const rmf = Math.min(rmfRaw, annualIncome * val("rmf_pct"));
  if (rmfRaw > rmf) notes.push("กองทุน SSF / RMF: ปรับลดไม่เกินสัดส่วนของเงินได้");
  if ("กองทุน SSF / RMF" in applied) applied["กองทุน SSF / RMF"] = rmf;
  const pvd = applied["กองทุนสำรองเลี้ยงชีพ"] ?? 0;
  if (rmf + pvd > val("retire_total")) {
    applied["กองทุนสำรองเลี้ยงชีพ"] = Math.max(0, val("retire_total") - rmf);
    notes.push("กองทุนกลุ่มเกษียณรวมกันเกินเพดาน ระบบปรับลด");
  }
  const personal = val("personal");
  const beforeDonation = personal + Object.entries(applied).filter(([k]) => k !== "เงินบริจาค").reduce((s, [, x]) => s + x, 0);
  if (d.selectedDeductions.includes("เงินบริจาค") && deductionStatus["เงินบริจาค"] === "counted") {
    const max = Math.max(0, annualIncome - expense - beforeDonation) * val("donation_pct");
    const raw = dedAmt("เงินบริจาค");
    if (raw > max) notes.push("เงินบริจาค: ปรับลดไม่เกิน 10% ของเงินได้หลังหักค่าใช้จ่ายและค่าลดหย่อนอื่น");
    applied["เงินบริจาค"] = Math.min(raw, max);
    if (raw > 0) notes.push("เงินบริจาค: ระบบนับตามยอดจริง ยังไม่รองรับการนับ 2 เท่าของบางประเภท (เช่น e-Donation ตามที่คู่มือกำหนด)");
  }
  const deductionTotal = personal + Object.values(applied).reduce((s, x) => s + x, 0);

  const pending = Object.entries(deductionStatus).filter(([, s]) => s === "pending").map(([k]) => k);
  if (pending.length > 0) notes.push(`รอยืนยันสิทธิ (ยังไม่นับในการคำนวณ): ${pending.join(", ")}`);
  const picked = (n: string) => d.selectedDeductions.includes(n) && deductionStatus[n] !== "ineligible" && dedAmt(n) > 0;
  if (picked("กองทุน SSF / RMF")) notes.push("SSF: ไม่พบสิทธิซื้อใหม่ในคู่มือปี 2568 ตรวจสอบก่อนใช้สิทธิ");
  if (picked("ค่าใช้จ่ายเพื่อการศึกษา")) notes.push("ค่าใช้จ่ายเพื่อการศึกษา: ไม่พบในคู่มือปี 2568 ตรวจสอบก่อนใช้สิทธิ");
  if (picked("กองทุนสำรองเลี้ยงชีพ")) notes.push("กองทุนสำรองเลี้ยงชีพ: คำนวณแบบย่อ ตรวจกับเอกสารจริง");
  if (picked("บุตร") && !d.deductionFacts) notes.push("บุตร: ระบบยังไม่ตรวจจำนวนคน ตรวจยอดตามเงื่อนไขบุตรแต่ละคน");
  if (picked("ประกันสังคม")) notes.push("ประกันสังคม: หักตามที่จ่ายจริงตามกฎหมายประกันสังคม");

  // ---- Tax ----
  const taxableIncome = Math.max(0, annualIncome - expense - deductionTotal);
  const prog = progressiveTax(taxableIncome, R.brackets);
  const taxByBrackets = prog.total;
  const altTax = otherIncome >= val("alt_min") ? otherIncome * val("alt_rate") : 0;
  const useAlt = altTax > val("alt_ignore") && altTax > taxByBrackets;
  if (useAlt) notes.push("ใช้วิธีคำนวณแบบ 0.5% ของเงินได้พึงประเมิน เพราะสูงกว่าวิธีเงินได้สุทธิ");
  const tax = useAlt ? altTax : taxByBrackets;
  const withheldTax = toAmount(d.withheldTax) + items.reduce((s, i) => s + i.withheld, 0);
  const balance = round2(tax - withheldTax); // > 0 pay more, < 0 refund

  const estimateOnly = !R.allVerified;
  if (R.fallback && d.taxYear) notes.push(`กฎที่ใช้คำนวณอ้างอิงปี ${R.year} ไม่ใช่ปี ${d.taxYear} (รอตรวจสอบ)`);
  else if (d.taxYear === "2569") notes.push("ปีภาษี 2569: เป็นประมาณการ ใช้หลักเกณฑ์ปี 2568 เพราะกรมสรรพากรยังไม่ออกคู่มือปี 2569 (รอตรวจสอบ)");

  return {
    hasErrors, annualIncome, grossOther: otherIncome, grossSalary: salaryIncome,
    deductionTotal: round2(deductionTotal),
    salaryExpense: round2(expense), // total expenses (name kept for the existing UI)
    taxableIncome: round2(taxableIncome), estimatedTax: round2(tax),
    taxByBrackets: round2(taxByBrackets), altTax: round2(altTax),
    method: useAlt ? ("alt-0.5%" as const) : ("progressive" as const),
    bracketRows: prog.rows.map((x) => ({ ...x, tax: round2(x.tax) })),
    withheldTax, balance, estimateOnly, rulesYear: R.year,
    deductionStatus, appliedDeductions: applied, pendingDeductionPotential: round2(pendingPotential), unclassifiedIncome: unclassified,
    needsReview: unclassified.length > 0 || pending.length > 0 || estimateOnly,
    notes,
  };
}

export const fmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 0 });
export const RD_URL = "https://www.rd.go.th";
