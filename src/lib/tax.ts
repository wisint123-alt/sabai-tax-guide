// DEMO ONLY: simplified rules for illustration. NOT verified against the
// Revenue Department. Every number here must be confirmed before real use.
export const RATES_VERIFIED = false;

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

// Sample expense rule used by the prototype (unverified, salary-style only).
export const DEMO_EXPENSE_RATE = 0.5;
export const DEMO_EXPENSE_CAP = 100000;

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

export const MAX_AMOUNT = 100_000_000;

/** Returns a Thai error message, or null when the value is acceptable (empty = 0). */
export function validateAmount(raw: string | undefined | null): string | null {
  const v = String(raw ?? "").trim();
  if (v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) return "กรุณากรอกเป็นตัวเลขเท่านั้น";
  if (n < 0) return "จำนวนเงินต้องไม่ติดลบ";
  if (n > MAX_AMOUNT) return "ตัวเลขสูงเกินไป (ไม่เกิน 100,000,000 บาท)";
  return null;
}

export function toAmount(raw: string | undefined | null): number {
  if (validateAmount(raw) !== null) return 0;
  const v = String(raw ?? "").trim();
  return v === "" ? 0 : Number(v);
}

export type SummaryInput = {
  monthlySalary: string;
  bonus: string;
  otherIncome: string;
  selectedDeductions: string[];
  deductionAmounts: Record<string, string>;
};

export function computeSummary(d: SummaryInput) {
  const fields = [d.monthlySalary, d.bonus, d.otherIncome, ...d.selectedDeductions.map((n) => d.deductionAmounts[n] ?? "")];
  const hasErrors = fields.some((v) => validateAmount(v) !== null);
  const annualIncome = toAmount(d.monthlySalary) * 12 + toAmount(d.bonus) + toAmount(d.otherIncome);
  const deductionTotal = d.selectedDeductions.reduce((s, n) => s + toAmount(d.deductionAmounts[n]), 0);
  const salaryExpense = Math.min(DEMO_EXPENSE_CAP, annualIncome * DEMO_EXPENSE_RATE);
  const taxableIncome = Math.max(0, annualIncome - salaryExpense - deductionTotal);
  const estimatedTax = Math.round(progressiveTax(taxableIncome).total);
  return { hasErrors, annualIncome, deductionTotal, salaryExpense, taxableIncome, estimatedTax };
}

export const fmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 0 });

export const RD_URL = "https://www.rd.go.th";
