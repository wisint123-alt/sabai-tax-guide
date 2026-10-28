import { createServerFn } from "@tanstack/react-start";

// AI only rewords numbers/rules already shown on the page. It never calculates tax.
type Input = { step: number; title: string; lines: string[] };

export const explainStep = createServerFn({ method: "POST" })
  .inputValidator((i: Input) => {
    if (!i || typeof i.step !== "number" || !Array.isArray(i.lines) || i.lines.length > 40) throw new Error("ข้อมูลไม่ถูกต้อง");
    return { step: i.step, title: String(i.title).slice(0, 200), lines: i.lines.map((l) => String(l).slice(0, 300)) };
  })
  .handler(async ({ data }) => {
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    const instructions =
      "คุณช่วยอธิบายผลคำนวณภาษีเงินได้บุคคลธรรมดาไทยเป็นภาษาไทยง่าย ๆ สำหรับคนที่ไม่รู้เรื่องภาษี " +
      "ใช้เฉพาะตัวเลขและกฎที่ให้มาเท่านั้น ห้ามคำนวณใหม่ ห้ามเพิ่มตัวเลข เพดาน อัตรา หรือกฎที่ไม่ได้ให้มา ห้ามรับรองว่าถูกต้อง " +
      "ตอบไม่เกิน 5 ประโยคสั้น ๆ และปิดท้ายด้วยประโยค: นี่เป็นตัวอย่างที่ยังไม่ยืนยันความถูกต้องทางภาษี";
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions,
        input: `ขั้นที่ ${data.step}: ${data.title}\nข้อมูลที่แสดงในหน้า:\n${data.lines.join("\n")}`,
      });
      const r = res as unknown as { output_text?: string; output?: { content?: { type?: string; text?: string }[] }[] };
      const text = r.output_text ?? (r.output ?? []).flatMap((o) => o.content ?? []).filter((c) => c.type === "output_text").map((c) => c.text ?? "").join("");
      return { ok: true as const, text: text.trim() };
    } catch (e) {
      if (e instanceof GatewayError) {
        const code = (e as { httpStatus?: number }).httpStatus;
        return { ok: false as const, text: code === 429 ? "มีผู้ใช้จำนวนมาก กรุณาลองใหม่ภายหลัง" : code === 402 ? "เครดิต AI หมด กรุณาเติมเครดิต" : "ยังสร้างคำอธิบายไม่ได้ ลองใหม่อีกครั้ง" };
      }
      throw e;
    }
  });
