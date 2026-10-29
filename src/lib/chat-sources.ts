// Curated, reviewed sources the AI chat may cite. AI never invents citations:
// the server attaches metadata from this list by id. Facts come from tax-rules.ts.
import { RULESETS, BRACKETS_2568, SRC_2568, LAST_REVIEWED } from "@/lib/tax-rules";

export type ChatSource = { id: string; title: string; url: string; taxYear: string; lastReviewed: string };

export const CHAT_SOURCES: ChatSource[] = [
  { id: "rd-pnd90-2568", title: "คำแนะนำการกรอกแบบ ภ.ง.ด.90 ปีภาษี 2568 (กรมสรรพากร)", url: SRC_2568, taxYear: "2568", lastReviewed: LAST_REVIEWED },
];

/** Fallback official pointer when no reviewed source supports an answer (not a citation). */
export const RD_HOME = "https://www.rd.go.th";

/** Plain-text knowledge given to the model: only verified 2568 rule values. */
export function knowledgeText(): string {
  const rules = (RULESETS["2568"] ?? []).filter((r) => r.status === "verified");
  const fmt = (r: { value: number; unit: string }) => (r.unit === "ratio" ? `${+(r.value * 100).toFixed(2)}%` : `${r.value.toLocaleString("th-TH")} บาท`);
  const lines = rules.map((r) => `- ${r.label}: ${fmt(r)}`);
  let lo = 0;
  const br = BRACKETS_2568.map((b) => { const s = `- เงินได้สุทธิ ${lo.toLocaleString("th-TH")}–${b.upTo === Infinity ? "ขึ้นไป" : b.upTo.toLocaleString("th-TH")}: ${b.rate * 100}%`; lo = b.upTo; return s; });
  return `[แหล่ง rd-pnd90-2568 | ปีภาษี 2568]\nค่าที่ตรวจแล้ว:\n${lines.join("\n")}\nอัตราภาษีขั้นบันได:\n${br.join("\n")}`;
}
