import type { IncomeSource } from "@/lib/tax-rules";
import type { Child } from "@/lib/deductions";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type ChatMessage = { role: "assistant" | "user"; text: string };

/** Single data model shared by every page. Stored only in this browser. */
export type TaxData = {
  version: 1;
  /** "sample" until the person edits any value; then "user". */
  source: "sample" | "user" | "empty";
  taxYear: string;
  userType: string;
  monthlySalary: string;
  bonus: string;
  otherIncome: string;
  /** Optional (round 1 of tax-engine fix): key of OTHER_INCOME_TYPES in tax.ts. */
  otherIncomeType?: string;
  otherIncomeActualCost?: string;
  withheldTax?: string;
  /** Income/deduction questionnaires (guided modules). */
  incomeCategories?: string[];
  incomeSources?: IncomeSource[];
  deductionFacts?: Record<string, Record<string, string>>;
  children?: Child[];
  selectedDeductions: string[];
  deductionAmounts: Record<string, string>;
  documentChecks: string[];
  messages: ChatMessage[];
  chatDraft: string;
  showDemo: boolean;
};

export const WELCOME: ChatMessage = {
  role: "assistant",
  text: "สวัสดีค่ะ ฉันคือ AI Tax Assistant (โหมดตัวอย่าง) ช่วยอธิบายเรื่องภาษีให้เข้าใจง่ายได้ ลองถามคำถาม หรือเลือกคำถามตัวอย่างด้านล่างได้เลยค่ะ",
};

export const sampleData = (): TaxData => ({
  version: 1,
  source: "sample",
  taxYear: "2568",
  userType: "salary",
  monthlySalary: "420000",
  bonus: "0",
  otherIncome: "0",
  selectedDeductions: ["ค่าลดหย่อนส่วนตัว"],
  deductionAmounts: { "ค่าลดหย่อนส่วนตัว": "60000" },
  incomeCategories: ["40_1"],
  incomeSources: [],
  deductionFacts: {},
  children: [],
  documentChecks: [],
  messages: [WELCOME],
  chatDraft: "",
  showDemo: true,
});

export const emptyData = (): TaxData => ({
  ...sampleData(),
  source: "empty",
  monthlySalary: "",
  bonus: "",
  otherIncome: "",
  selectedDeductions: [],
  deductionAmounts: {},
  incomeCategories: [],
  incomeSources: [],
  deductionFacts: {},
  children: [],
});

const KEY = "ai-tax-assistant:v1";

type Patch = Partial<TaxData> | ((d: TaxData) => Partial<TaxData>);
type Ctx = {
  data: TaxData;
  hydrated: boolean;
  update: (p: Patch, markUser?: boolean) => void;
  loadSample: () => void;
  clearAll: () => void;
};

const TaxCtx = createContext<Ctx | null>(null);

export function TaxDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<TaxData>(sampleData);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.version === 1) setData({ ...sampleData(), ...parsed });
      }
    } catch {
      /* corrupted storage: fall back to sample data */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }, [data, hydrated]);

  const update = useCallback((p: Patch, markUser = true) => {
    setData((d) => {
      const patch = typeof p === "function" ? p(d) : p;
      return { ...d, ...patch, ...(markUser ? { source: "user" as const } : {}) };
    });
  }, []);

  return (
    <TaxCtx.Provider
      value={{ data, hydrated, update, loadSample: () => setData(sampleData()), clearAll: () => setData(emptyData()) }}
    >
      {children}
    </TaxCtx.Provider>
  );
}

export function useTaxData() {
  const c = useContext(TaxCtx);
  if (!c) throw new Error("TaxDataProvider missing");
  return c;
}
