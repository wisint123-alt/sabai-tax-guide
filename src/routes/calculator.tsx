import { createFileRoute } from "@tanstack/react-router";
import { Page, Card, DemoNotice } from "@/components/Shell";
import { useTax, compute } from "@/lib/store";
import { fmt } from "@/lib/tax";

export const Route = createFileRoute("/calculator")({
  head: () => ({ meta: [{ title: "คำนวณภาษี (ตัวอย่าง) — AI Tax Assistant" }, { name: "description", content: "ดูการคำนวณภาษีทีละขั้นด้วยข้อมูลตัวอย่าง" }, { property: "og:title", content: "คำนวณภาษีทีละขั้น" }, { property: "og:description", content: "การคำนวณแบบขั้นบันไดด้วยข้อมูลตัวอย่าง" }] }),
  component: Calc,
});

function Calc() {
  const { data } = useTax();
  const r = compute(data);
  const Row = ({ a, b, bold }: { a: string; b: string; bold?: boolean }) => (
    <div className={`flex justify-between py-1 ${bold ? "font-bold" : ""}`}><span>{a}</span><span>{b}</span></div>
  );
  return (
    <Page step={4} title="คำนวณภาษีทีละขั้น" intro="ข้อมูลตัวอย่าง (DEMO DATA) — ไม่ใช่ผลการคำนวณจริง">
      <DemoNotice />
      <Card>
        <h2 className="font-bold text-primary">ขั้นที่ 1: เงินได้</h2>
        <Row a="เงินได้ 40(1) (ตัวอย่าง)" b={`${fmt(data.salary)} บาท`} />
      </Card>
      <Card>
        <h2 className="font-bold text-primary">ขั้นที่ 2: หักค่าใช้จ่าย</h2>
        <Row a="50% แต่ไม่เกิน 100,000" b={`− ${fmt(r.expense)}`} />
      </Card>
      <Card>
        <h2 className="font-bold text-primary">ขั้นที่ 3: หักค่าลดหย่อน</h2>
        {r.deductions.map((d) => <Row key={d.label} a={d.label} b={`− ${fmt(d.amount)}`} />)}
        <Row bold a="รวมค่าลดหย่อน" b={`− ${fmt(r.totalDed)}`} />
      </Card>
      <Card>
        <h2 className="font-bold text-primary">ขั้นที่ 4: เงินได้สุทธิ</h2>
        <Row bold a="เงินได้สุทธิ" b={`${fmt(r.net)} บาท`} />
      </Card>
      <Card>
        <h2 className="font-bold text-primary">ขั้นที่ 5: อัตราภาษีขั้นบันได</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-muted-foreground"><th>ช่วงเงินได้</th><th>อัตรา</th><th className="text-right">ภาษี</th></tr></thead>
            <tbody>
              {r.tax.rows.map((x) => (
                <tr key={x.from} className="border-t"><td className="py-1">{fmt(x.from)}–{fmt(x.to)}</td><td>{x.rate * 100}%</td><td className="text-right">{fmt(x.tax)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 rounded-lg bg-secondary p-3 text-center text-lg font-bold text-secondary-foreground">
          ภาษีโดยประมาณ (ตัวอย่าง): {fmt(r.tax.total)} บาท
        </div>
      </Card>
    </Page>
  );
}
