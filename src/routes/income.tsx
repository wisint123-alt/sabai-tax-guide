import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/income")({
  head: () => ({
    meta: [
      { title: "กรอกข้อมูลรายได้ — AI Tax Assistant" },
      { name: "description", content: "กรอกรายได้ตัวอย่างทั้งปีเพื่อเตรียมสรุปภาษี (ต้นแบบ)" },
      { property: "og:title", content: "กรอกข้อมูลรายได้ — AI Tax Assistant" },
      { property: "og:description", content: "กรอกรายได้ตัวอย่างทั้งปีเพื่อเตรียมสรุปภาษี (ต้นแบบ)" },
    ],
  }),
  component: () => <TaxApp page="income" />,
});
