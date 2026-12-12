import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/deductions")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ค่าลดหย่อนภาษี — AI Tax Assistant" },
      { name: "description", content: "เลือกหัวข้อค่าลดหย่อนและใส่ยอดตัวอย่าง (ต้นแบบ)" },
      { property: "og:title", content: "ค่าลดหย่อนภาษี — AI Tax Assistant" },
      { property: "og:description", content: "เลือกหัวข้อค่าลดหย่อนและใส่ยอดตัวอย่าง (ต้นแบบ)" },
    ],
  }),
  component: () => <TaxApp page="deductions" />,
});
