import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, DemoNotice } from "@/components/Shell";

export const Route = createFileRoute("/chat")({
  head: () => ({ meta: [{ title: "ปรึกษา AI ภาษี — AI Tax Assistant" }, { name: "description", content: "ถามคำถามภาษีเงินได้บุคคลธรรมดา (คำตอบตัวอย่าง)" }, { property: "og:title", content: "ปรึกษา AI ภาษี" }, { property: "og:description", content: "แชทถามเรื่องภาษีแบบเข้าใจง่าย" }] }),
  component: Chat,
});

const SAMPLES: [string, string][] = [
  ["ต้องยื่นภาษีไหม", "โดยทั่วไป ถ้ามีเงินเดือนเกินเกณฑ์ที่กฎหมายกำหนดในปีนั้น ต้องยื่นแบบ แม้ภาษีสุดท้ายจะเป็น 0 บาท ลองตรวจสอบเกณฑ์ล่าสุดที่เว็บไซต์กรมสรรพากรนะครับ"],
  ["ลดหย่อนอะไรได้บ้าง", "ตัวอย่างที่พบบ่อย: ลดหย่อนส่วนตัว คู่สมรส บุตร บิดามารดา ประกันสังคม ประกันชีวิต และกองทุนบางประเภท แต่ละรายการมีเพดานและเงื่อนไข ดูได้ที่หน้า “ค่าลดหย่อน”"],
  ["ยื่นภาษีเมื่อไหร่", "ปกติยื่นภาษีของปีที่แล้วในช่วงต้นปี (มกราคม–มีนาคม) และการยื่นออนไลน์มักขยายเวลาให้ ควรตรวจสอบประกาศของกรมสรรพากรปีนั้น ๆ"],
  ["ฟรีแลนซ์เป็นเงินได้ประเภทไหม", "ส่วนใหญ่เป็น 40(2) ถ้ารับจ้างทำงานเป็นครั้งคราว แต่บางงานอาจเป็น 40(6) หรือ 40(8) ขึ้นอยู่กับลักษณะงาน แนะนำให้ปรึกษาเจ้าหน้าที่"],
];

type Msg = { role: "user" | "ai"; text: string };

function reply(q: string) {
  const hit = SAMPLES.find(([k]) => k.split(" ").some((w) => q.includes(w.slice(0, 4))));
  return hit ? hit[1] : "นี่คือคำตอบตัวอย่างครับ 🙂 ในเวอร์ชันต้นแบบ ผมยังตอบได้เฉพาะคำถามตัวอย่าง ลองกดคำถามด้านบน หรือโทรสอบถามกรมสรรพากร 1161";
}

function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "ai", text: "สวัสดีครับ 👋 ผมคือผู้ช่วยภาษี (เวอร์ชันสาธิต) อยากถามเรื่องภาษีอะไรครับ?" }]);
  const [text, setText] = useState("");
  const send = (q: string) => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "ai", text: reply(q) }]);
    setText("");
  };
  return (
    <Page step={5} title="ปรึกษา AI ภาษี" intro="ถามคำถามเกี่ยวกับภาษีเงินได้บุคคลธรรมดา">
      <DemoNotice>คำตอบในแชทนี้เป็นคำตอบตัวอย่างที่เขียนไว้ล่วงหน้า ยังไม่ได้เชื่อมต่อ AI จริง และไม่ใช่คำปรึกษาภาษีที่ตรวจสอบแล้ว</DemoNotice>
      <div className="flex flex-wrap gap-2">
        {SAMPLES.map(([q]) => <button key={q} onClick={() => send(q)} className="rounded-full border bg-card px-3 py-1 text-sm text-primary">{q}?</button>)}
      </div>
      <div className="h-96 space-y-3 overflow-y-auto rounded-xl border bg-card p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === "user" ? "justify-end" : ""}`}>
            {m.role === "ai" && <span className="text-2xl">🤖</span>}
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{m.text}</div>
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="พิมพ์คำถาม..." className="flex-1 rounded-lg border border-input bg-card px-3 py-3" />
        <button className="rounded-lg bg-primary px-5 font-medium text-primary-foreground">ส่ง</button>
      </form>
    </Page>
  );
}
