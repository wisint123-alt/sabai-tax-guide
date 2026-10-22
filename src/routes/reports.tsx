import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "รายงานและเอกสาร — AI Tax Assistant" },
      { name: "description", content: "รายการเอกสารที่ควรเตรียมและสรุปข้อมูลตัวอย่าง" },
      { property: "og:title", content: "รายงานและเอกสาร — AI Tax Assistant" },
      { property: "og:description", content: "รายการเอกสารที่ควรเตรียมและสรุปข้อมูลตัวอย่าง" },
    ],
  }),
  component: () => <TaxApp page="reports" />,
});
