import type { IncomeSource } from "@/lib/tax-rules";
import type { Child } from "@/lib/deductions";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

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
  user: { id: string; email: string | null } | null;
  cloud: CloudStatus;
  deleteCloudData: () => Promise<boolean>;
};
export type CloudStatus = "off" | "loading" | "saving" | "saved" | "error";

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

  // ---- Account sync (Lovable Cloud). Guests keep browser-only storage. ----
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);
  const [cloud, setCloud] = useState<CloudStatus>("off");
  const cloudReady = useRef(false);
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data: u }) => { if (alive && u.user) setUser({ id: u.user.id, email: u.user.email ?? null }); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        cloudReady.current = false; setCloud("off"); setUser(null);
        setData(sampleData()); // don't leave the account's data on a shared device
        return;
      }
      if (session?.user) setUser((p) => (p?.id === session.user.id ? p : { id: session.user.id, email: session.user.email ?? null }));
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!hydrated || !user) return;
    let alive = true;
    cloudReady.current = false;
    setCloud("loading");
    (async () => {
      const { data: row, error } = await supabase.from("tax_records").select("data").eq("user_id", user.id).maybeSingle();
      if (!alive) return;
      if (error) { setCloud("error"); return; }
      const saved = row?.data as Partial<TaxData> | undefined;
      if (saved && saved.version === 1) setData({ ...sampleData(), ...saved });
      cloudReady.current = true;
      setCloud("saved");
    })();
    return () => { alive = false; };
  }, [hydrated, user]);

  useEffect(() => {
    if (!user || !cloudReady.current) return;
    setCloud("saving");
    const t = setTimeout(async () => {
      const { error } = await supabase.from("tax_records").upsert({ user_id: user.id, data: data as unknown as Exclude<Json, null>, updated_at: new Date().toISOString() });
      setCloud(error ? "error" : "saved");
    }, 800);
    return () => clearTimeout(t);
  }, [data, user]);

  const deleteCloudData = useCallback(async () => {
    if (!user) return false;
    const { error } = await supabase.from("tax_records").delete().eq("user_id", user.id);
    if (error) return false;
    cloudReady.current = false;
    setData(emptyData());
    setTimeout(() => { cloudReady.current = false; }, 0);
    setCloud("off");
    return true;
  }, [user]);

  const update = useCallback((p: Patch, markUser = true) => {
    setData((d) => {
      const patch = typeof p === "function" ? p(d) : p;
      return { ...d, ...patch, ...(markUser ? { source: "user" as const } : {}) };
    });
  }, []);

  return (
    <TaxCtx.Provider
      value={{ data, hydrated, update, loadSample: () => setData(sampleData()), clearAll: () => setData(emptyData()), user, cloud, deleteCloudData }}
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
