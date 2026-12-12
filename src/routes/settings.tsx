import { createFileRoute } from "@tanstack/react-router";
import TaxApp from "@/components/TaxApp";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ตั้งค่า — AI Tax Assistant" },
      { name: "description", content: "ตั้งค่าคำเตือน ปีภาษี และจัดการข้อมูลในเครื่องนี้" },
      { property: "og:title", content: "ตั้งค่า — AI Tax Assistant" },
      { property: "og:description", content: "ตั้งค่าคำเตือน ปีภาษี และจัดการข้อมูลในเครื่องนี้" },
    ],
  }),
  component: () => <TaxApp page="settings" />,
});
