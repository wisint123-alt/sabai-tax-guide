import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { RD_URL } from "@/lib/tax";

export const STEPS = [
  { to: "/", label: "หน้าแรก" },
  { to: "/personal", label: "ข้อมูลส่วนตัว" },
  { to: "/income", label: "ประเภทรายได้" },
  { to: "/deductions", label: "ค่าลดหย่อน" },
  { to: "/calculator", label: "คำนวณภาษี" },
  { to: "/chat", label: "ปรึกษา AI" },
  { to: "/documents", label: "เอกสาร" },
  { to: "/summary", label: "สรุป" },
] as const;

export function DemoNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-warning-foreground/30 bg-warning p-3 text-sm text-warning-foreground">
      <strong>⚠️ ตัวอย่างเท่านั้น (Demo):</strong>{" "}
      {children ?? "ตัวเลขนี้ใช้ข้อมูลสมมติและกฎแบบย่อ ไม่ใช่คำแนะนำภาษีที่ตรวจสอบแล้ว โปรดตรวจสอบกับกรมสรรพากร"}
    </div>
  );
}

export function Page({ step, title, intro, children }: { step: number; title: string; intro?: string; children: ReactNode }) {
  const prev = STEPS[step - 1];
  const next = STEPS[step + 1];
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <Link to="/" className="font-bold text-primary">🧾 AI Tax Assistant</Link>
          <span className="text-xs text-muted-foreground">ขั้นตอน {step}/{STEPS.length - 1}</span>
        </div>
        <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-4 pb-2">
          {STEPS.slice(1).map((s) => (
            <Link key={s.to} to={s.to} className="whitespace-nowrap rounded-full px-3 py-1 text-xs text-muted-foreground"
              activeProps={{ className: "bg-primary text-primary-foreground" }}>
              {s.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {intro && <p className="mt-1 text-muted-foreground">{intro}</p>}
        </div>
        {children}
        <div className="flex justify-between gap-3 pt-4">
          {prev ? <Link to={prev.to} className="rounded-lg border bg-card px-5 py-3 font-medium">← ย้อนกลับ</Link> : <span />}
          {next && <Link to={next.to} className="rounded-lg bg-primary px-5 py-3 font-medium text-primary-foreground">ถัดไป: {next.label} →</Link>}
        </div>
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        ต้นแบบ (Prototype) · ไม่ใช่บริการยื่นภาษีจริง · ข้อมูลอ้างอิง:{" "}
        <a href={RD_URL} target="_blank" rel="noreferrer" className="text-primary underline">กรมสรรพากร (rd.go.th)</a>
      </footer>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border bg-card p-4 shadow-sm ${className}`}>{children}</div>;
}

export const inputCls = "w-full rounded-lg border border-input bg-card px-3 py-2";
