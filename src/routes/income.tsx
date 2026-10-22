import { createFileRoute } from "@tanstack/react-router";
import { Page, Card, inputCls } from "@/components/Shell";
import { useTax } from "@/lib/store";
import { RD_URL } from "@/lib/tax";

export const Route = createFileRoute("/income")({
  head: () => ({ meta: [{ title: "ประเภทรายได้ 40(1)–40(8) — AI Tax Assistant" }, { name: "description", content: "อธิบายเงินได้ 8 ประเภทแบบง่าย" }, { property: "og:title", content: "ประเภทรายได้" }, { property: "og:description", content: "อธิบายเงินได้ 8 ประเภทแบบง่าย" }] }),
  component: Income,
});

const TYPES: [string, string, string][] = [
  ["40(1)", "เงินเดือน ค่าจ้าง", "พนักงานบริษัทได้เงินเดือนทุกเดือน โบนัส"],
  ["40(2)", "ค่ารับจ้างทำงาน / ค่านายหน้า", "ฟรีแลนซ์รับเขียนบทความเป็นครั้งคราว"],
  ["40(3)", "ค่าลิขสิทธิ์", "ค่าลิขสิทธิ์เพลง หนังสือ"],
  ["40(4)", "ดอกเบี้ย เงินปันผล", "ดอกเบี้ยเงินฝาก เงินปันผลหุ้น"],
  ["40(5)", "ค่าเช่าทรัพย์สิน", "ให้เช่าคอนโด ให้เช่ารถ"],
  ["40(6)", "วิชาชีพอิสระ", "แพทย์ ทนาย วิศวกร สถาปนิก นักบัญชี"],
  ["40(7)", "รับเหมา (ออกวัสดุเอง)", "รับเหมาสร้างบ้านโดยซื้อวัสดุเอง"],
  ["40(8)", "ธุรกิจ / การค้า / อื่น ๆ", "ขายของออนไลน์ เปิดร้านอาหาร"],
];

function Income() {
  const { data, set } = useTax();
  const toggle = (k: string) =>
    set({ incomeTypes: data.incomeTypes.includes(k) ? data.incomeTypes.filter((x) => x !== k) : [...data.incomeTypes, k] });
  return (
    <Page step={2} title="ประเภทรายได้" intro="กฎหมายแบ่งเงินได้เป็น 8 ประเภท (มาตรา 40) เลือกประเภทที่คุณมี">
      <div className="grid gap-3 sm:grid-cols-2">
        {TYPES.map(([k, name, ex]) => (
          <label key={k} className={`cursor-pointer rounded-xl border p-4 ${data.incomeTypes.includes(k) ? "border-primary bg-secondary" : "bg-card"}`}>
            <div className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={data.incomeTypes.includes(k)} onChange={() => toggle(k)} />
              <div>
                <div className="font-bold text-primary">{k} {name}</div>
                <div className="text-sm text-muted-foreground">ตัวอย่าง: {ex}</div>
              </div>
            </div>
          </label>
        ))}
      </div>
      <Card>
        <label className="block">รายได้ 40(1) ทั้งปี (ตัวอย่าง, บาท)
          <input type="number" className={inputCls} value={data.salary} onChange={(e) => set({ salary: +e.target.value })} />
        </label>
        <p className="mt-2 text-xs text-muted-foreground">ต้นแบบนี้คำนวณเฉพาะเงินได้ 40(1) เพื่อความง่าย</p>
      </Card>
      <p className="text-sm">📘 อ่านรายละเอียดอย่างเป็นทางการ: <a className="text-primary underline" href={RD_URL} target="_blank" rel="noreferrer">กรมสรรพากร — เงินได้พึงประเมิน (ลิงก์อ้างอิง)</a></p>
    </Page>
  );
}
