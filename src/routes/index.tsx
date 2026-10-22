import { createFileRoute, Link } from "@tanstack/react-router";
import { STEPS } from "@/components/Shell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Tax Assistant — ผู้ช่วยภาษีเงินได้บุคคลธรรมดา" },
      { name: "description", content: "เข้าใจภาษีเงินได้บุคคลธรรมดาแบบง่าย ๆ ด้วยผู้ช่วย AI (ต้นแบบ ใช้ข้อมูลตัวอย่าง)" },
      { property: "og:title", content: "AI Tax Assistant" },
      { property: "og:description", content: "ผู้ช่วยภาษีที่เป็นมิตร สำหรับมือใหม่ (ต้นแบบ)" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="min-h-screen">
      <section className="bg-hero px-4 py-16 text-primary-foreground">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-5xl">🤖🧾</div>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">AI Tax Assistant</h1>
          <p className="mt-3 text-lg opacity-90">ผู้ช่วยภาษีเงินได้บุคคลธรรมดา เข้าใจง่าย สำหรับคนที่ไม่เคยรู้เรื่องภาษีมาก่อน</p>
          <Link to="/personal" className="mt-8 inline-block rounded-xl bg-card px-8 py-4 text-lg font-bold text-primary shadow-lg">
            เริ่มต้นใช้งาน →
          </Link>
          <p className="mt-4 text-sm opacity-80">ต้นแบบ (Prototype) · ใช้ข้อมูลตัวอย่างเท่านั้น · ไม่ใช่การยื่นภาษีจริง</p>
        </div>
      </section>
      <section className="mx-auto max-w-4xl px-4 py-10">
        <h2 className="mb-4 text-xl font-bold">ขั้นตอนการใช้งาน</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {STEPS.slice(1).map((s, i) => (
            <Link key={s.to} to={s.to} className="flex items-center gap-3 rounded-xl border bg-card p-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-bold text-secondary-foreground">{i + 1}</span>
              {s.label}
            </Link>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          🔒 เราไม่ขอเลขประจำตัวผู้เสียภาษีหรือเอกสารยืนยันตัวตนใด ๆ ข้อมูลทั้งหมดอยู่ในเบราว์เซอร์ของคุณเท่านั้น
        </p>
      </section>
    </div>
  );
}
