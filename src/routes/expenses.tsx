import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/expenses")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "จัดการรายได้-ค่าใช้จ่าย — AI Tax Assistant" },
      { name: "description", content: "ดูสรุปรายการรายได้ที่บันทึกไว้ (ต้นแบบ)" },
      { property: "og:title", content: "จัดการรายได้-ค่าใช้จ่าย — AI Tax Assistant" },
      { property: "og:description", content: "ดูสรุปรายการรายได้ที่บันทึกไว้ (ต้นแบบ)" },
    ],
  }),
  component: () => <TaxApp page="expenses" />,
});
