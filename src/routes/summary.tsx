import { createFileRoute, Link } from "@tanstack/react-router";
import { Page, Card, DemoNotice } from "@/components/Shell";
import { useTax, compute } from "@/lib/store";
import { fmt, RD_URL } from "@/lib/tax";

export const Route = createFileRoute("/summary")({
  head: () => ({ meta: [{ title: "สรุปภาษี (ตัวอย่าง) — AI Tax Assistant" }, { name: "description", content: "สรุปรายได้ ค่าลดหย่อน และภาษีโดยประมาณจากข้อมูลตัวอย่าง" }, { property: "og:title", content: "สรุปภาษี" }, { property: "og:description", content: "สรุปผลและขั้นตอนต่อไป" }] }),
  component: Summary,
});

function Summary() {
  const { data } = useTax();
  const r = compute(data);
  const stats = [
    ["รายได้", data.salary], ["ค่าใช้จ่าย", r.expense], ["ค่าลดหย่อน", r.totalDed], ["เงินได้สุทธิ", r.net],
  ] as const;
  return (
    <Page step={7} title={`สรุปภาษีปี ${data.year}${data.nickname ? ` ของ ${data.nickname}` : ""}`} intro="ผลสรุปจากข้อมูลตัวอย่าง">
      <DemoNotice>ผลนี้เป็นการประมาณจากข้อมูลสมมติ ไม่ใช่คำแนะนำภาษีที่ตรวจสอบแล้ว และเว็บไซต์นี้ไม่ได้ยื่นแบบภาษีให้คุณ</DemoNotice>
      <div className="grid grid-cols-2 gap-3">
        {stats.map(([k, v]) => <Card key={k}><div className="text-sm text-muted-foreground">{k}</div><div className="text-xl font-bold">{fmt(v)}</div></Card>)}
      </div>
      <div className="bg-hero rounded-xl p-6 text-center text-primary-foreground">
        <div className="text-sm opacity-90">ภาษีโดยประมาณ (DEMO)</div>
        <div className="text-4xl font-bold">{fmt(r.tax.total)} บาท</div>
      </div>
      <Card>
        <h2 className="mb-2 font-bold">ขั้นตอนต่อไป</h2>
        <ol className="list-decimal space-y-1 pl-5">
          <li>เตรียมเอกสารตาม <Link to="/documents" className="text-primary underline">รายการเอกสาร</Link></li>
          <li>ตรวจสอบกฎและเพดานลดหย่อนล่าสุดที่ <a href={RD_URL} target="_blank" rel="noreferrer" className="text-primary underline">กรมสรรพากร</a></li>
          <li>ยื่นแบบด้วยตนเองผ่านระบบ e-Filing ของกรมสรรพากร (ลิงก์อ้างอิง)</li>
          <li>หากไม่แน่ใจ ปรึกษาเจ้าหน้าที่ (Call Center 1161) หรือผู้เชี่ยวชาญด้านภาษี</li>
        </ol>
      </Card>
      <Link to="/personal" className="block text-center text-primary underline">เริ่มใหม่ / แก้ไขข้อมูล</Link>
    </Page>
  );
}
