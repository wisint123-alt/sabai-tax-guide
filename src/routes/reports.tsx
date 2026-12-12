import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "รายงานและเอกสาร — AI Tax Assistant" },
      { name: "description", content: "รายการเอกสารที่ควรเตรียมและสรุปข้อมูลตัวอย่าง" },
      { property: "og:title", content: "รายงานและเอกสาร — AI Tax Assistant" },
      { property: "og:description", content: "รายการเอกสารที่ควรเตรียมและสรุปข้อมูลตัวอย่าง" },
    ],
  }),
  component: () => <TaxApp page="reports" />,
});
