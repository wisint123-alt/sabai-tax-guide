// Prepared demo answers. Answers carry only source ids; the page looks up titles/URLs in TAX_SOURCES.
import { getSource } from "@/lib/tax-sources";

export type ChatAnswer = { text: string; sourceIds: string[]; needsVerification: boolean };
export type ChatContext = { taxYear?: string; incomeCategories?: string[] };

const R = ["rd-pnd90-2568"];
const VERIFY: ChatAnswer = { text: "ข้อมูลนี้ต้องตรวจสอบเพิ่มเติม กับกรมสรรพากรก่อน แหล่งที่ตรวจแล้วในต้นแบบยังไม่ครอบคลุมหัวข้อนี้ ลองถามเรื่องอัตราภาษีขั้นบันได ค่าใช้จ่ายตามประเภทเงินได้ หรือค่าลดหย่อนพื้นฐานได้ค่ะ", sourceIds: ["rd-home"], needsVerification: true };

export const PREPARED: { keys: RegExp; personal?: boolean; answer: ChatAnswer }[] = [
  { keys: /ขั้นบันได|อัตราภาษี|เสียภาษี.*กี่|เงินเดือน.*ภาษี|ภาษี.*เงินเดือน/, answer: { text: "ภาษีบุคคลธรรมดาคิดจาก \"เงินได้สุทธิ\" (รายได้ทั้งปี หักค่าใช้จ่าย และหักค่าลดหย่อน) แล้วคิดอัตราแบบขั้นบันได ยิ่งเงินได้สุทธิสูง ส่วนที่เกินแต่ละขั้นจะเสียอัตราสูงขึ้น ตัวอย่างเพื่อทำความเข้าใจ (ไม่ใช่กฎ): ถ้าเงินได้สุทธิอยู่ในขั้นแรกทั้งหมด จะยังไม่เสียภาษีในส่วนนั้น ดูตัวเลขของคุณได้ที่หน้า 'คำนวณภาษี' (ผลเป็นตัวอย่างที่ยังไม่ยืนยัน)", sourceIds: R, needsVerification: false } },
  { keys: /ค่าใช้จ่าย|40\s*\(/, answer: { text: "เงินได้แต่ละประเภทตามมาตรา 40(1)-(8) หักค่าใช้จ่ายได้ต่างกัน บางประเภทหักแบบเหมา บางประเภทเลือกหักตามจริงได้ ควรจัดประเภทรายได้ให้ถูกก่อน ในหน้า 'กรอกข้อมูลรายได้' จะมีคำถามช่วยจัดประเภท", sourceIds: R, needsVerification: false } },
  { keys: /พ่อ|แม่|บิดา|มารดา/, personal: true, answer: { text: "ค่าลดหย่อนบิดามารดามีเงื่อนไข เช่น อายุและเงินได้ของบิดามารดา และการใช้สิทธิของพี่น้องในปีเดียวกัน การเลือกในระบบไม่ได้แปลว่าได้สิทธิอัตโนมัติ ตอบคำถามเงื่อนไขได้ที่หน้า 'ค่าลดหย่อนภาษี'", sourceIds: R, needsVerification: false } },
  { keys: /คู่สมรส|สามี|ภรรยา|บุตร|ลูก/, personal: true, answer: { text: "ค่าลดหย่อนคู่สมรสและบุตรขึ้นกับเงื่อนไข เช่น คู่สมรสมีเงินได้หรือไม่ และสถานะของบุตร ตรวจเงื่อนไขทีละข้อได้ที่หน้า 'ค่าลดหย่อนภาษี' ถ้าไม่แน่ใจให้เลือก 'ไม่แน่ใจ' ระบบจะยังไม่นับให้", sourceIds: R, needsVerification: false } },
  { keys: /ประกันชีวิต|ประกันสุขภาพ|ดอกเบี้ย.*บ้าน|เงินกู้.*บ้าน|บริจาค|กองทุน|rmf|ssf|สำรองเลี้ยงชีพ/i, personal: true, answer: { text: "รายการนี้อยู่ในหัวข้อค่าลดหย่อนที่มีในคู่มือ ภ.ง.ด.90 แต่ละรายการมีเพดานและเงื่อนไขเฉพาะ ต้องมีหลักฐานประกอบ ดูเพดานและเงื่อนไขที่ระบบมีได้ในหน้า 'ค่าลดหย่อนภาษี' และใช้หน้า 'คำนวณภาษี' ดูผลตัวอย่าง", sourceIds: R, needsVerification: false } },
  { keys: /0\.5|ครึ่งเปอร์เซ็นต์|ร้อยละ\s*0/, answer: { text: "ผู้มีเงินได้ประเภทอื่นนอกจากเงินเดือน ที่มีเงินได้ถึงเกณฑ์ ต้องเทียบภาษีแบบขั้นบันไดกับวิธีคิด 0.5% ของเงินได้ แล้วชำระตามวิธีที่ได้ยอดสูงกว่า หน้า 'คำนวณภาษี' จะแสดงว่าใช้วิธีใดในผลตัวอย่าง", sourceIds: R, needsVerification: false } },
];

export function answerQuestion(q: string, ctx: ChatContext = {}): ChatAnswer {
  const year = ctx.taxYear;
  const m = q.match(/25\d\d/);
  if ((m && m[0] !== "2568") || (year && year !== "2568" && !m)) {
    return { text: `แหล่งที่ตรวจแล้วในต้นแบบนี้ครอบคลุมเฉพาะปีภาษี 2568 กฎของปี ${m?.[0] ?? year} ต้องตรวจสอบกับกรมสรรพากรก่อน`, sourceIds: ["rd-home"], needsVerification: true };
  }
  const hit = PREPARED.find((p) => p.keys.test(q));
  if (hit?.personal && !year) return { text: "ขอถามก่อนหนึ่งข้อค่ะ: คุณต้องการดูสำหรับปีภาษีใด? (เลือกได้ที่หน้าตั้งค่า)", sourceIds: [], needsVerification: true };
  if (/ขายของ|ออนไลน์|ฟรีแลนซ์|รับจ้าง/.test(q) && !(ctx.incomeCategories?.length)) return { text: "ขอถามก่อนหนึ่งข้อค่ะ: รายได้นี้เป็นการรับจ้างทำงานให้ผู้อื่น หรือเป็นการขายสินค้า/ทำธุรกิจเอง? คำตอบนี้ช่วยจัดประเภทเงินได้ในหน้า 'กรอกข้อมูลรายได้'", sourceIds: [], needsVerification: true };
  return sanitize(hit ? hit.answer : VERIFY);
}

/** Drop unknown ids; anything without a reviewed source needs verification. */
export function sanitize(a: ChatAnswer): ChatAnswer {
  const ids = a.sourceIds.filter((id) => getSource(id));
  const reviewed = ids.some((id) => getSource(id)?.status === "reviewed");
  return { ...a, sourceIds: ids, needsVerification: a.needsVerification || ids.length !== a.sourceIds.length || !reviewed };
}
