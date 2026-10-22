import { createFileRoute } from "@tanstack/react-router";
import { Page, Card, inputCls } from "@/components/Shell";
import { useTax } from "@/lib/store";

export const Route = createFileRoute("/personal")({
  head: () => ({ meta: [{ title: "ข้อมูลส่วนตัว — AI Tax Assistant" }, { name: "description", content: "กรอกข้อมูลตัวอย่างสำหรับปีภาษี" }, { property: "og:title", content: "ข้อมูลส่วนตัว" }, { property: "og:description", content: "กรอกข้อมูลตัวอย่างสำหรับปีภาษี" }] }),
  component: Personal,
});

function Personal() {
  const { data, set } = useTax();
  return (
    <Page step={1} title="ข้อมูลส่วนตัว" intro="กรอกข้อมูลตัวอย่าง (สมมติ) เพื่อดูว่าระบบทำงานอย่างไร">
      <Card className="space-y-4">
        <p className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">🔒 ห้ามกรอกเลขประจำตัวผู้เสียภาษีหรือข้อมูลจริง ใช้ข้อมูลสมมติเท่านั้น</p>
        <label className="block">ปีภาษี (ตัวอย่าง)
          <select className={inputCls} value={data.year} onChange={(e) => set({ year: e.target.value })}>
            <option>2567</option><option>2568</option>
          </select>
        </label>
        <label className="block">ชื่อเล่น (ไม่บังคับ)
          <input className={inputCls} value={data.nickname} placeholder="เช่น น้องเอ" onChange={(e) => set({ nickname: e.target.value })} />
        </label>
        <fieldset>
          <legend>สถานภาพ</legend>
          <div className="mt-1 flex gap-4">
            <label><input type="radio" checked={data.status === "single"} onChange={() => set({ status: "single" })} /> โสด</label>
            <label><input type="radio" checked={data.status === "married"} onChange={() => set({ status: "married" })} /> สมรส</label>
          </div>
        </fieldset>
        {data.status === "married" && (
          <label className="block"><input type="checkbox" checked={data.spouseNoIncome} onChange={(e) => set({ spouseNoIncome: e.target.checked })} /> คู่สมรสไม่มีเงินได้</label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label>จำนวนบุตร<input type="number" min={0} className={inputCls} value={data.children} onChange={(e) => set({ children: +e.target.value })} /></label>
          <label>บิดามารดาที่อุปการะ<input type="number" min={0} max={2} className={inputCls} value={data.parents} onChange={(e) => set({ parents: +e.target.value })} /></label>
        </div>
      </Card>
    </Page>
  );
}
