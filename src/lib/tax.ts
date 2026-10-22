// DEMO ONLY: simplified rules for illustration. Verify with the Revenue Department.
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

export const fmt = (n: number) => n.toLocaleString("th-TH", { maximumFractionDigits: 0 });

export const RD_URL = "https://www.rd.go.th";
