import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp.jsx";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Tax Assistant — ผู้ช่วยภาษีเงินได้บุคคลธรรมดา" },
      { name: "description", content: "ผู้ช่วยภาษีอัจฉริยะ (ต้นแบบ) ช่วยกรอกรายได้ ตรวจค่าลดหย่อน และดูตัวอย่างการคำนวณภาษี" },
      { property: "og:title", content: "AI Tax Assistant" },
      { property: "og:description", content: "ผู้ช่วยภาษีเงินได้บุคคลธรรมดาแบบเข้าใจง่าย (ต้นแบบ)" },
    ],
  }),
  component: TaxApp,
});
