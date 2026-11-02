export type SourceEntry = { id: string; title: string; url: string; taxYear?: string; effectiveDate?: string; lastReviewed: string; status: "reviewed" | "pending"; note?: string };
export const TAX_SOURCES: SourceEntry[] = [
  { id: "rd-pnd90-2568", title: "ภ.ง.ด.90 วิธีกรอกแบบแสดงรายการภาษีเงินได้บุคคลธรรมดา ปีภาษี 2568 (กรมสรรพากร)", url: "https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf", taxYear: "2568", lastReviewed: "2026-10-23", status: "reviewed" },
  { id: "rd-home", title: "เว็บไซต์กรมสรรพากร (หน้าหลัก ใช้เป็นจุดตรวจสอบทั่วไป ไม่ใช่แหล่งยืนยันหลักเกณฑ์เฉพาะเรื่อง)", url: "https://www.rd.go.th/", lastReviewed: "2026-10-23", status: "pending" },
];
export const getSource = (id: string) => TAX_SOURCES.find((s) => s.id === id);
