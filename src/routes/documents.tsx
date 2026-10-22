import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Card } from "@/components/Shell";
import { useTax } from "@/lib/store";

export const Route = createFileRoute("/documents")({
  head: () => ({ meta: [{ title: "รายการเอกสาร — AI Tax Assistant" }, { name: "description", content: "เอกสารที่อาจต้องเตรียมตามข้อมูลที่เลือก" }, { property: "og:title", content: "รายการเอกสาร" }, { property: "og:description", content: "เช็กลิสต์เอกสารสำหรับยื่นภาษี" }] }),
  component: Docs,
});

function Docs() {
  const { data } = useTax();
  const items = [
    data.incomeTypes.includes("40(1)") && "หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) จากนายจ้าง",
    data.incomeTypes.some((t) => t !== "40(1)") && "หลักฐานรายได้อื่น ๆ เช่น 50 ทวิ จากผู้ว่าจ้าง ใบแจ้งดอกเบี้ย/ปันผล",
    data.socialSecurity > 0 && "หลักฐานการจ่ายเงินสมทบประกันสังคม (มักแสดงใน 50 ทวิ)",
    data.lifeInsurance > 0 && "หนังสือรับรองการชำระเบี้ยประกันชีวิต",
    data.children > 0 && "ข้อมูลบุตรที่ใช้สิทธิ์ลดหย่อน",
    data.parents > 0 && "ข้อมูลบิดามารดาที่อุปการะเลี้ยงดู",
    data.status === "married" && "ข้อมูลคู่สมรส",
    data.hasDonation && "ใบเสร็จรับเงินบริจาค / หลักฐาน e-Donation",
  ].filter(Boolean) as string[];
  const [done, setDone] = useState<string[]>([]);
  return (
    <Page step={6} title="รายการเอกสารที่อาจต้องใช้" intro="สร้างจากข้อมูลที่คุณเลือก — ไม่ต้องอัปโหลดเอกสารใด ๆ ในเว็บนี้">
      <Card>
        {items.map((it) => (
          <label key={it} className="flex items-start gap-3 border-b py-3 last:border-0">
            <input type="checkbox" className="mt-1" checked={done.includes(it)} onChange={() => setDone((d) => d.includes(it) ? d.filter((x) => x !== it) : [...d, it])} />
            <span className={done.includes(it) ? "text-muted-foreground line-through" : ""}>{it}</span>
          </label>
        ))}
      </Card>
      <p className="text-sm text-muted-foreground">รายการนี้เป็นแนวทางเบื้องต้น เอกสารที่ต้องใช้จริงอาจแตกต่างไป</p>
    </Page>
  );
}
