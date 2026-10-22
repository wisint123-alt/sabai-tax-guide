import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "AI Tax Chat — AI Tax Assistant" },
      { name: "description", content: "ถามคำถามภาษีและดูคำตอบตัวอย่าง ยังไม่เชื่อม AI จริง" },
      { property: "og:title", content: "AI Tax Chat — AI Tax Assistant" },
      { property: "og:description", content: "ถามคำถามภาษีและดูคำตอบตัวอย่าง ยังไม่เชื่อม AI จริง" },
    ],
  }),
  component: () => <TaxApp page="chat" />,
});
