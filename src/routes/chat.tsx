import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "AI Tax Chat — AI Tax Assistant" },
      { name: "description", content: "ถามคำถามภาษีเงินได้บุคคลธรรมดา AI ตอบจากแหล่งอ้างอิงกรมสรรพากรที่ตรวจทานแล้ว" },
      { property: "og:title", content: "AI Tax Chat — AI Tax Assistant" },
      { property: "og:description", content: "ถามคำถามภาษีเงินได้บุคคลธรรมดา AI ตอบจากแหล่งอ้างอิงกรมสรรพากรที่ตรวจทานแล้ว" },
    ],
  }),
  component: () => <TaxApp page="chat" />,
});
