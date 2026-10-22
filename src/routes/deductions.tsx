import { createFileRoute } from "@tanstack/react-router";
import { Page, Card, DemoNotice, inputCls } from "@/components/Shell";
import { useTax } from "@/lib/store";

export const Route = createFileRoute("/deductions")({
  head: () => ({ meta: [{ title: "ตรวจสอบค่าลดหย่อน — AI Tax Assistant" }, { name: "description", content: "ดูว่าคุณอาจใช้ค่าลดหย่อนอะไรได้บ้าง" }, { property: "og:title", content: "ตรวจสอบค่าลดหย่อน" }, { property: "og:description", content: "คำถามง่าย ๆ เพื่อตรวจสอบสิทธิ์ลดหย่อน" }] }),
  component: Deductions,
});

function Deductions() {
  const { data, set } = useTax();
  const Q = ({ q, v, on }: { q: string; v: boolean; on: (b: boolean) => void }) => (
    <div className="flex items-center justify-between gap-3 border-b py-3 last:border-0">
      <span>{q}</span>
      <div className="flex shrink-0 gap-1">
        {[true, false].map((b) => (
          <button key={String(b)} onClick={() => on(b)} className={`rounded-lg px-3 py-1 text-sm ${v === b ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{b ? "ใช่" : "ไม่ใช่"}</button>
        ))}
      </div>
    </div>
  );
  return (
    <Page step={3} title="ตรวจสอบค่าลดหย่อน" intro="ตอบคำถามง่าย ๆ เพื่อดูว่าอาจใช้สิทธิ์ลดหย่อนอะไรได้บ้าง">
      <DemoNotice>เพดานและเงื่อนไขในหน้านี้เป็นแบบย่อเพื่อการสาธิต อาจเปลี่ยนแปลงทุกปี ต้องตรวจสอบกับกรมสรรพากร</DemoNotice>
      <Card>
        <h2 className="mb-2 font-bold">👨‍👩‍👧 ครอบครัว</h2>
        <p className="text-sm">ลดหย่อนส่วนตัว ✅ ทุกคนได้ · คู่สมรส: {data.status === "married" && data.spouseNoIncome ? "✅" : "—"} · บุตร {data.children} คน · บิดามารดา {data.parents} คน</p>
        <p className="text-xs text-muted-foreground">(แก้ไขได้ที่หน้าข้อมูลส่วนตัว)</p>
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">🛡️ ประกันและการออม</h2>
        <Q q="จ่ายเงินสมทบประกันสังคมหรือไม่?" v={data.socialSecurity > 0} on={(b) => set({ socialSecurity: b ? 9000 : 0 })} />
        {data.socialSecurity > 0 && <label className="block py-2 text-sm">ยอดประกันสังคม (ตัวอย่าง)<input type="number" className={inputCls} value={data.socialSecurity} onChange={(e) => set({ socialSecurity: +e.target.value })} /></label>}
        <Q q="มีเบี้ยประกันชีวิตหรือไม่?" v={data.lifeInsurance > 0} on={(b) => set({ lifeInsurance: b ? 20000 : 0 })} />
        {data.lifeInsurance > 0 && <label className="block py-2 text-sm">เบี้ยประกันชีวิต (ตัวอย่าง)<input type="number" className={inputCls} value={data.lifeInsurance} onChange={(e) => set({ lifeInsurance: +e.target.value })} /></label>}
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">🎁 เงินบริจาค</h2>
        <Q q="มีการบริจาคให้องค์กรที่รับรองหรือไม่?" v={data.hasDonation} on={(b) => set({ hasDonation: b })} />
        <p className="text-xs text-muted-foreground">ต้นแบบนี้ยังไม่รวมเงินบริจาคในการคำนวณ (ใช้แสดงในรายการเอกสารเท่านั้น)</p>
      </Card>
    </Page>
  );
}
