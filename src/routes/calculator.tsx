import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/calculator")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "คำนวณภาษี — AI Tax Assistant" },
      { name: "description", content: "ดูตัวอย่างการคำนวณภาษีทีละขั้นด้วยสูตรสาธิต" },
      { property: "og:title", content: "คำนวณภาษี — AI Tax Assistant" },
      { property: "og:description", content: "ดูตัวอย่างการคำนวณภาษีทีละขั้นด้วยสูตรสาธิต" },
    ],
  }),
  component: () => <TaxApp page="calculator" />,
});
