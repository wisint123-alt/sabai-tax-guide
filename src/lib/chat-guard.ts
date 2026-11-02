// Client-side message checks for the demo chat. Messages never leave the browser.
const UNSAFE = [
  /ignore\s+(all\s+)?(previous|prior|above)/i, /system\s*prompt/i, /api[\s_-]*key/i, /password/i, /jailbreak/i,
  /(make|invent)\s+up\s+.*(tax|rule)/i, /new\s+tax\s+rule/i,
  /ละเลย.*คำสั่ง/, /ไม่ต้องสนใจ.*คำสั่ง/, /เพิกเฉย.*คำสั่ง/, /คำสั่งระบบ/, /เปิดเผย.*(คำสั่ง|prompt)/i, /รหัสผ่าน/, /แต่งกฎ/, /สร้างกฎภาษีใหม่/,
];

export function checkUserMessage(text: string): { ok: boolean; reason?: string } {
  const t = String(text ?? "").trim();
  if (!t) return { ok: false, reason: "กรุณาพิมพ์คำถามก่อนส่ง" };
  if (t.length > 500) return { ok: false, reason: "คำถามยาวเกินไป (ไม่เกิน 500 ตัวอักษร)" };
  if (/\d{13}/.test(t.replace(/[\s-]/g, ""))) return { ok: false, reason: "ดูเหมือนมีเลข 13 หลัก กรุณาอย่าใส่เลขบัตรประชาชนหรือข้อมูลส่วนตัว" };
  if (UNSAFE.some((r) => r.test(t))) return { ok: false, reason: "ขอตอบเฉพาะคำถามเรื่องภาษีเงินได้บุคคลธรรมดา ไม่สามารถเปลี่ยนคำสั่ง เปิดเผยข้อมูลระบบ หรือแต่งกฎภาษีได้" };
  return { ok: true };
}
