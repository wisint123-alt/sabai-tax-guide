// Thai personal income tax engine (Sabai Tax Guide).
// Rules source: Revenue Department, PND.90 instructions for tax year 2568
// https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf
// Tax year 2569 rules are NOT yet confirmed: results for 2569 are estimates.
// RATES_VERIFIED stays false until the numbers are cross-checked with the RD calculator.
export const RATES_VERIFIED = false;
export const RULES_TAX_YEAR = "2568";

export const BRACKETS = [
  { upTo: 150000, rate: 0 },
  { upTo: 300000, rate: 0.05 },
  { upTo: 500000, rate: 0.1 },
  { upTo: 750000, rate: 0.15 },
  { upTo: 1000000, rate: 0.2 },
  { upTo: 2000000, rate: 0.25 },
  { upTo: 5000000, rate: 0.3 },
  { upTo: Infinity, rate: 0.35 },
];

// Kept for backward compatibility. 40(1)+40(2): 50% of income, max 100,000 combined.
export const DEMO_EXPENSE_RATE = 0.5;
export const DEMO_EXPENSE_CAP = 100000;
export const PERSONAL_ALLOWANCE = 60000;
export const ALT_RATE = 0.005; // method 2: 0.5% of gross 40(2)-(8) income
export const ALT_MIN_INCOME = 120000; // compare only when 40(2)-(8) income >= this
export const ALT_IGNORE_AT_OR_BELOW = 5000; // if 0.5% <= this, use method 1

export function progressiveTax(net: number) {
  let prev = 0;
  const rows: { from: number; to: number; rate: number; tax: number }[] = [];
  for (const b of BRACKETS) {
    if (net <= prev) break;
    const top = Math.min(net, b.upTo);
    rows.push({ from: prev, to: top, rate: b.rate, tax: (top - prev) * b.rate });
    prev = b.upTo;
  }
  return { rows, total: rows.reduce((s, r) => s + r.tax, 0) };
}

/** How the "other income" field is treated. kind: pool = 50%/100k shared with salary (40(1),(2)),
 *  none = no expense, flat = lump-sum percentage, actual = user enters real cost. */
export const OTHER_INCOME_TYPES: Record<string, { label: string; kind: "pool" | "none" | "flat" | "actual"; rate?: number }> = {
  "40_2": { label: "40(2) รับจ้างทั่วไป/ฟรีแลนซ์ (หักเหมา 50% รวมกับเงินเดือนไม่เกิน 100,000)", kind: "pool" },
  "40_4": { label: "40(4) ดอกเบี้ย/เงินปันผล (หักค่าใช้จ่ายไม่ได้)", kind: "none" },
  "40_5_building": { label: "40(5) เช่าบ้าน/อาคาร/แพ (เหมา 30%)", kind: "flat", rate: 0.3 },
  "40_5_farmland": { label: "40(5) เช่าที่ดินเกษตร (เหมา 20%)", kind: "flat", rate: 0.2 },
  "40_5_land": { label: "40(5) เช่าที่ดินอื่น (เหมา 15%)", kind: "flat", rate: 0.15 },
  "40_5_vehicle": { label: "40(5) เช่ายานพาหนะ (เหมา 30%)", kind: "flat", rate: 0.3 },
  "40_5_other": { label: "40(5) เช่าทรัพย์สินอื่น (เหมา 10%)", kind: "flat", rate: 0.1 },
  "40_6_medical": { label: "40(6) แพทย์/โรคศิลปะ/ประณีตศิลปกรรม (เหมา 60%)", kind: "flat", rate: 0.6 },
  "40_6_other": { label: "40(6) กฎหมาย/วิศวกรรม/สถาปัตย์/บัญชี (เหมา 30%)", kind: "flat", rate: 0.3 },
  "40_7": { label: "40(7) รับเหมาจัดหาสัมภาระ (เหมา 60%)", kind: "flat", rate: 0.6 },
  "40_8_flat60": { label: "40(8) ธุรกิจที่ตารางกำหนดเหมา 60% (เช่น ขายของที่ไม่ได้ผลิต)", kind: "flat", rate: 0.6 },
  actual: { label: "40(5)-(8) ใช้ค่าใช้จ่ายจริง (กรอกยอดต้นทุนจริง)", kind: "actual" },
};

export const MAX_AMOUNT = 100_000_000;
const PLAIN = /^\d+(\.\d{1,2})?$/;
const COMMA = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/;

/** Returns a Thai error message, or null when the value is acceptable (empty = 0). */
export function validateAmount(raw: string | undefined | null): string | null {
  const v = String(raw ?? "").trim();
  if (v === "") return null;
  if (/^-\s*\d/.test(v)) return "จำนวนเงินต้องไม่ติดลบ";
  if (/^\d+(,\d+)*\.\d{3,}$/.test(v) || /^\d+\.\d{3,}$/.test(v)) return "ทศนิยมไม่เกิน 2 ตำแหน่ง";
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
  monthlySalary: string;
  bonus: string;
  otherIncome: string;
  selectedDeductions: string[];
  deductionAmounts: Record<string, string>;
  // Optional new fields (old saved data without them still works).
  taxYear?: string;
  userType?: string;
  otherIncomeType?: string; // key of OTHER_INCOME_TYPES, default "40_2"
  otherIncomeActualCost?: string;
  withheldTax?: string; // total tax already withheld (50 tawi)
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeSummary(d: SummaryInput) {
  const notes: string[] = [];
  const dedAmt = (n: string) => toAmount(d.deductionAmounts[n]);
  const fields = [
    d.monthlySalary, d.bonus, d.otherIncome, d.otherIncomeActualCost, d.withheldTax,
    ...d.selectedDeductions.map((n) => d.deductionAmounts[n] ?? ""),
  ];
  const hasErrors = fields.some((v) => validateAmount(v) !== null);

  const salaryIncome = toAmount(d.monthlySalary) * 12 + toAmount(d.bonus);
  const otherIncome = toAmount(d.otherIncome);
  const annualIncome = salaryIncome + otherIncome;

  // ---- Expenses by income type ----
  const typeKey = d.otherIncomeType && OTHER_INCOME_TYPES[d.otherIncomeType] ? d.otherIncomeType : "40_2";
  const rule = OTHER_INCOME_TYPES[typeKey]!;
  const pool = salaryIncome + (rule.kind === "pool" ? otherIncome : 0);
  let expense = Math.min(DEMO_EXPENSE_CAP, pool * DEMO_EXPENSE_RATE);
  if (otherIncome > 0) {
    if (rule.kind === "flat") expense += otherIncome * (rule.rate ?? 0);
    if (rule.kind === "actual") {
      const empty = String(d.otherIncomeActualCost ?? "").trim() === "";
      const cost = toAmount(d.otherIncomeActualCost);
      if (empty) notes.push("เลือกใช้ค่าใช้จ่ายจริงแต่ยังไม่ได้กรอกต้นทุน ระบบจึงยังไม่หักค่าใช้จ่ายส่วนนี้");
      if (cost > otherIncome) notes.push("ค่าใช้จ่ายจริงมากกว่ารายได้ ระบบจำกัดไม่เกินรายได้ กรุณาตรวจสอบ (กฎกรณีขาดทุนยังไม่ยืนยัน)");
      expense += Math.min(cost, otherIncome);
    }
    if (!d.otherIncomeType) {
      notes.push("รายได้อื่นถูกนับเป็นเงินได้ 40(2) (หักเหมา 50% ร่วมกับเงินเดือน) หากเป็นเช่า ขายของ หรือวิชาชีพอิสระ ให้เลือกประเภทให้ตรง ตัวเลขจึงจะถูกต้อง");
    }
  }

  // ---- Deductions with caps ----
  const applied: Record<string, number> = {};
  const cap = (name: string, max: number, why: string) => {
    const v = dedAmt(name);
    if (v > max) notes.push(`${name}: ปรับลดเหลือ ${max.toLocaleString("th-TH")} บาท (${why})`);
    applied[name] = Math.min(v, max);
  };
  for (const n of d.selectedDeductions) {
    if (n === "ค่าลดหย่อนส่วนตัว") continue; // always applied automatically below
    if (n === "คู่สมรสไม่มีเงินได้") cap(n, 60000, "เพดานคู่สมรส");
    else if (n === "บิดามารดา") cap(n, 120000, "30,000 ต่อคน สูงสุด 4 คน");
    else if (n === "ประกันชีวิต") cap(n, 100000, "เพดานประกันชีวิต");
    else if (n === "ประกันสุขภาพ") cap(n, 25000, "เพดานประกันสุขภาพตนเอง (ส่วนของบิดามารดา 15,000 ยังไม่แยกในแอป)");
    else if (n === "ดอกเบี้ยเงินกู้บ้าน") cap(n, 100000, "เพดานดอกเบี้ยกู้บ้าน");
    else if (n !== "เงินบริจาค") applied[n] = dedAmt(n);
  }
  // life + health together max 100,000 (reduce health first)
  const life = applied["ประกันชีวิต"] ?? 0;
  const health = applied["ประกันสุขภาพ"] ?? 0;
  if (life + health > 100000) {
    applied["ประกันสุขภาพ"] = Math.max(0, 100000 - life);
    notes.push("ประกันชีวิตรวมประกันสุขภาพเกิน 100,000 ระบบปรับลดส่วนประกันสุขภาพ");
  }
  // retirement group (RMF/SSF + provident fund) max 500,000 and RMF max 30% of income
  const rmf = Math.min(applied["กองทุน SSF / RMF"] ?? 0, annualIncome * 0.3);
  if ((applied["กองทุน SSF / RMF"] ?? 0) > rmf) notes.push("กองทุน SSF / RMF: ปรับลดไม่เกิน 30% ของเงินได้");
  if ("กองทุน SSF / RMF" in applied) applied["กองทุน SSF / RMF"] = rmf;
  const pvd = applied["กองทุนสำรองเลี้ยงชีพ"] ?? 0;
  if (rmf + pvd > 500000) {
    applied["กองทุนสำรองเลี้ยงชีพ"] = Math.max(0, 500000 - rmf);
    notes.push("กองทุนกลุ่มเกษียณรวมกันเกิน 500,000 ระบบปรับลด");
  }
  const beforeDonation = PERSONAL_ALLOWANCE + Object.values(applied).reduce((s, v) => s + v, 0);
  if (d.selectedDeductions.includes("เงินบริจาค")) {
    const base = Math.max(0, annualIncome - expense - beforeDonation);
    const max = base * 0.1;
    const v = dedAmt("เงินบริจาค");
    if (v > max) notes.push("เงินบริจาค: ปรับลดไม่เกิน 10% ของเงินได้หลังหักค่าใช้จ่ายและค่าลดหย่อนอื่น");
    applied["เงินบริจาค"] = Math.min(v, max);
  }
  const deductionTotal = PERSONAL_ALLOWANCE + Object.values(applied).reduce((s, v) => s + v, 0);

  const picked = (n: string) => d.selectedDeductions.includes(n) && dedAmt(n) > 0;
  if (picked("กองทุน SSF / RMF")) notes.push("SSF: ไม่พบสิทธิซื้อใหม่ในคู่มือปี 2568 ตรวจสอบก่อนใช้สิทธิ");
  if (picked("ค่าใช้จ่ายเพื่อการศึกษา")) notes.push("ค่าใช้จ่ายเพื่อการศึกษา: ไม่พบในคู่มือปี 2568 ตรวจสอบก่อนใช้สิทธิ");
  if (picked("กองทุนสำรองเลี้ยงชีพ")) notes.push("กองทุนสำรองเลี้ยงชีพ: คำนวณแบบย่อ (ส่วนเกิน 10,000 มีเงื่อนไขเงินได้ยกเว้น) ตรวจกับเอกสารจริง");
  if (picked("บุตร")) notes.push("บุตร: 30,000 ต่อคน (คนที่ 2 เป็นต้นไปที่เกิดตั้งแต่ปี 2561 ได้เพิ่ม 30,000) ระบบยังไม่ตรวจจำนวนคน");
  if (picked("ประกันสังคม")) notes.push("ประกันสังคม: หักตามที่จ่ายจริงตามกฎหมายประกันสังคม");

  // ---- Tax ----
  const taxableIncome = Math.max(0, annualIncome - expense - deductionTotal);
  const taxByBrackets = progressiveTax(taxableIncome).total;
  // Method 2 (0.5%): compare when 40(2)-(8) income >= 120,000; skip if result <= 5,000.
  const altTax = otherIncome >= ALT_MIN_INCOME ? otherIncome * ALT_RATE : 0;
  const useAlt = altTax > ALT_IGNORE_AT_OR_BELOW && altTax > taxByBrackets;
  if (useAlt) notes.push("ใช้วิธีคำนวณแบบ 0.5% ของเงินได้พึงประเมิน เพราะสูงกว่าวิธีเงินได้สุทธิ");
  const tax = useAlt ? altTax : taxByBrackets;
  const withheldTax = toAmount(d.withheldTax);
  const balance = round2(tax - withheldTax); // > 0 pay more, < 0 refund

  if (d.taxYear === "2569") notes.push("ปีภาษี 2569: เป็นประมาณการ ใช้หลักเกณฑ์ปี 2568 เพราะกรมสรรพากรยังไม่ออกคู่มือปี 2569");
  else if (d.taxYear && d.taxYear !== RULES_TAX_YEAR) notes.push(`กฎที่ใช้คำนวณอ้างอิงปี ${RULES_TAX_YEAR} ไม่ใช่ปี ${d.taxYear}`);

  return {
    hasErrors, annualIncome,
    deductionTotal: round2(deductionTotal),
    salaryExpense: round2(expense), // total expense (name kept for the existing UI)
    taxableIncome: round2(taxableIncome),
    estimatedTax: round2(tax),
    taxByBrackets: round2(taxByBrackets),
    altTax: round2(altTax),
    method: useAlt ? ("alt-0.5%" as const) : ("progressive" as const),
    withheldTax, balance,
    estimateOnly: d.taxYear === "2569",
    notes,
  };
}

export const fmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 0 });

export const RD_URL = "https://www.rd.go.th";
