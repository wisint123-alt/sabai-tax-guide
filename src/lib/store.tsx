import { createContext, useContext, useState, type ReactNode } from "react";
import { progressiveTax } from "./tax";

export type Data = {
  year: string;
  nickname: string;
  status: "single" | "married";
  spouseNoIncome: boolean;
  children: number;
  parents: number;
  incomeTypes: string[];
  salary: number;
  socialSecurity: number;
  lifeInsurance: number;
  hasDonation: boolean;
};

const initial: Data = {
  year: "2568",
  nickname: "",
  status: "single",
  spouseNoIncome: false,
  children: 0,
  parents: 0,
  incomeTypes: ["40(1)"],
  salary: 480000,
  socialSecurity: 9000,
  lifeInsurance: 20000,
  hasDonation: false,
};

const Ctx = createContext<{ data: Data; set: (p: Partial<Data>) => void } | null>(null);

export function TaxProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(initial);
  return <Ctx.Provider value={{ data, set: (p) => setData((d) => ({ ...d, ...p })) }}>{children}</Ctx.Provider>;
}

export function useTax() {
  const c = useContext(Ctx);
  if (!c) throw new Error("TaxProvider missing");
  return c;
}

// Simplified demo calculation
export function compute(d: Data) {
  const expense = Math.min(d.salary * 0.5, 100000);
  const deductions = [
    { label: "ลดหย่อนส่วนตัว", amount: 60000 },
    ...(d.status === "married" && d.spouseNoIncome ? [{ label: "คู่สมรส (ไม่มีรายได้)", amount: 60000 }] : []),
    ...(d.children > 0 ? [{ label: `บุตร ${d.children} คน`, amount: d.children * 30000 }] : []),
    ...(d.parents > 0 ? [{ label: `บิดามารดา ${d.parents} คน`, amount: d.parents * 30000 }] : []),
    { label: "ประกันสังคม", amount: Math.min(d.socialSecurity, 9000) },
    { label: "เบี้ยประกันชีวิต", amount: Math.min(d.lifeInsurance, 100000) },
  ];
  const totalDed = deductions.reduce((s, x) => s + x.amount, 0);
  const net = Math.max(0, d.salary - expense - totalDed);
  const tax = progressiveTax(net);
  return { expense, deductions, totalDed, net, tax };
}
