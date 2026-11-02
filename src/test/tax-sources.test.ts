import { describe, it, expect } from "vitest";
import { TAX_SOURCES, getSource } from "@/lib/tax-sources";
import { PREPARED, answerQuestion, sanitize } from "@/lib/chat-answers";
describe("chat sources", () => {
  it("prepared answers cite only known sources", () => { for (const p of PREPARED) for (const id of p.answer.sourceIds) expect(getSource(id)).toBeTruthy(); });
  it("no URLs in answer text", () => { for (const p of PREPARED) expect(p.answer.text).not.toMatch(/https?:|www\./); });
  it("source URLs are on rd.go.th", () => { for (const s of TAX_SOURCES) expect(s.url.startsWith("https://www.rd.go.th/")).toBe(true); });
  it("answer without source needs verification", () => expect(sanitize({ text: "x", sourceIds: [], needsVerification: false }).needsVerification).toBe(true));
  it("unknown id dropped and flagged", () => { const a = sanitize({ text: "x", sourceIds: ["fake"], needsVerification: false }); expect(a.sourceIds).toEqual([]); expect(a.needsVerification).toBe(true); });
  it("off-topic answer needs verification", () => expect(answerQuestion("ภาษีคริปโต", { taxYear: "2568" }).needsVerification).toBe(true));
  it("other tax year is not answered with 2568 rules", () => expect(answerQuestion("อัตราภาษีปี 2569").sourceIds).not.toContain("rd-pnd90-2568"));
  it("missing year asks back", () => expect(answerQuestion("ลดหย่อนพ่อแม่ได้ไหม", {}).sourceIds).toEqual([]));
});
