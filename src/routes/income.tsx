import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/income")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "กรอกข้อมูลรายได้ — AI Tax Assistant" },
      { name: "description", content: "กรอกรายได้ตัวอย่างทั้งปีเพื่อเตรียมสรุปภาษี (ต้นแบบ)" },
      { property: "og:title", content: "กรอกข้อมูลรายได้ — AI Tax Assistant" },
      { property: "og:description", content: "กรอกรายได้ตัวอย่างทั้งปีเพื่อเตรียมสรุปภาษี (ต้นแบบ)" },
    ],
  }),
  component: () => <TaxApp page="income" />,
});
