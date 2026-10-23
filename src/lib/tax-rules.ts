// Configurable tax-rule catalogue for the income questionnaire and deduction checks.
// Edit this file to review/update rules; the UI reads everything from here.
// No rule here has been reviewed by a tax professional yet, so every entry is
// "pending" (shown as "รอตรวจสอบ"). Do not add limits or conditions without a source.

export type RuleStatus = "pending" | "verified";
export type RuleMeta = {
  taxYear: string;
  sourceUrl: string;
  sourceTitle: string;
  effectiveDate: string | null; // ISO date, null when not known
  status: RuleStatus;
  lastReviewed: string | null; // ISO date of last human review
};

export const PND90_2568_URL = "https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf";
const pending = (): RuleMeta => ({
  taxYear: "2568",
  sourceUrl: PND90_2568_URL,
  sourceTitle: "คำแนะนำการกรอกแบบ ภ.ง.ด.90 ปีภาษี 2568 (กรมสรรพากร)",
  effectiveDate: null,
  status: "pending",
  lastReviewed: null,
});

/** A rule only counts as verified when it is marked verified AND has a review date. */
export const isVerified = (m: RuleMeta) => m.status === "verified" && !!m.lastReviewed;
export const statusLabel = (m: RuleMeta) => (isVerified(m) ? "ตรวจสอบแล้ว" : "รอตรวจสอบ");

/** Years with their own rule set. Other years fall back to the latest set and are flagged. */
export const RULE_YEARS = ["2568"];
export const rulesYearFor = (year: string) => (RULE_YEARS.includes(year) ? year : RULE_YEARS[RULE_YEARS.length - 1]!);

// ---------------- Income: Section 40(1)-(8) ----------------
export type IncomeSection = { id: string; title: string; plain: string; examples: string; meta: RuleMeta };
export const INCOME_SECTIONS: IncomeSection[] = [
  { id: "40(1)", title: "เงินเดือน ค่าจ้างจากการจ้างแรงงาน", plain: "เงินที่ได้เพราะเป็นลูกจ้างของนายจ้าง", examples: "เงินเดือน โบนัส ค่าล่วงเวลา", meta: pending() },
  { id: "40(2)", title: "ค่าจ้างจากหน้าที่หรืองานที่รับทำ", plain: "เงินจากการรับทำงานให้ผู้อื่น ที่ไม่ใช่การเป็นลูกจ้าง", examples: "ค่านายหน้า ค่าจ้างฟรีแลนซ์รายงาน", meta: pending() },
  { id: "40(3)", title: "ค่าลิขสิทธิ์และสิทธิอื่น", plain: "เงินจากการให้ใช้ผลงานหรือสิทธิของคุณ", examples: "ค่าลิขสิทธิ์หนังสือ เพลง ซอฟต์แวร์", meta: pending() },
  { id: "40(4)", title: "ดอกเบี้ย เงินปันผล", plain: "ผลตอบแทนจากเงินฝากหรือการลงทุน", examples: "ดอกเบี้ยเงินฝาก เงินปันผลหุ้น", meta: pending() },
  { id: "40(5)", title: "ค่าเช่าทรัพย์สิน", plain: "เงินจากการให้คนอื่นเช่าของของคุณ", examples: "ให้เช่าบ้าน คอนโด ที่ดิน รถ", meta: pending() },
  { id: "40(6)", title: "วิชาชีพอิสระ", plain: "เงินจากวิชาชีพที่กฎหมายกำหนด", examples: "แพทย์ ทนายความ วิศวกร สถาปนิก นักบัญชี ประณีตศิลปกรรม", meta: pending() },
  { id: "40(7)", title: "รับเหมาที่ต้องจัดหาสัมภาระเอง", plain: "รับเหมางาน และต้องลงทุนซื้อวัสดุหรืออุปกรณ์หลักเอง", examples: "รับเหมาก่อสร้างพร้อมวัสดุ", meta: pending() },
  { id: "40(8)", title: "ธุรกิจ การค้า และเงินได้อื่น", plain: "รายได้จากการทำธุรกิจหรือค้าขาย และเงินได้ที่ไม่เข้าข้อก่อนหน้า", examples: "ขายของออนไลน์ ร้านอาหาร", meta: pending() },
];

export type Classification = { section: string; otherKey: string | null }; // otherKey = OTHER_INCOME_TYPES key, null = not supported by calculator
export type SituationOption = { label: string; result: Classification };
export type Situation = {
  id: string; label: string; example: string;
  direct?: Classification; // no follow-up needed
  question?: string; options?: SituationOption[]; // follow-up (a "ไม่แน่ใจ" option is always added by the UI)
};

export const SITUATIONS: Situation[] = [
  { id: "salary", label: "ฉันได้รับเงินเดือนหรือโบนัสจากนายจ้าง", example: "พนักงานบริษัท ข้าราชการ", direct: { section: "40(1)", otherKey: null } },
  { id: "freelance", label: "ฉันรับงานอิสระหรือรับจ้างทำงาน", example: "กราฟิก นักเขียน ติวเตอร์ ช่างภาพ",
    question: "งานที่รับทำเป็นแบบไหน?", options: [
      { label: "รับจ้างทำงานให้ โดยใช้ฝีมือ/เวลาของตัวเอง ไม่ได้ลงทุนจัดหาวัสดุหลัก", result: { section: "40(2)", otherKey: "40_2" } },
      { label: "ใช้วิชาชีพแพทย์หรือประณีตศิลปกรรม", result: { section: "40(6)", otherKey: "40_6_medical" } },
      { label: "ใช้วิชาชีพกฎหมาย วิศวกรรม สถาปัตยกรรม หรือบัญชี", result: { section: "40(6)", otherKey: "40_6_other" } },
      { label: "รับเหมาและต้องซื้อวัสดุ/อุปกรณ์หลักเอง", result: { section: "40(7)", otherKey: "40_7" } },
      { label: "ทำเป็นธุรกิจ มีหน้าร้านหรือจ้างคนช่วย", result: { section: "40(8)", otherKey: "actual" } },
    ] },
  { id: "seller", label: "ฉันขายของ (ออนไลน์หรือหน้าร้าน)", example: "ขายเสื้อผ้า ขนม ของใช้",
    question: "สินค้าที่ขายมาจากไหน?", options: [
      { label: "ซื้อมาขายไป ไม่ได้ผลิตเอง", result: { section: "40(8)", otherKey: "40_8_flat60" } },
      { label: "ผลิตหรือทำเอง แล้วขาย", result: { section: "40(8)", otherKey: "actual" } },
    ] },
  { id: "rent", label: "ฉันให้เช่าทรัพย์สิน", example: "ห้องเช่า คอนโด ที่ดิน รถ",
    question: "ทรัพย์สินที่ให้เช่าคืออะไร?", options: [
      { label: "บ้าน อาคาร ห้อง หรือแพ", result: { section: "40(5)", otherKey: "40_5_building" } },
      { label: "ที่ดินที่ใช้ทำเกษตร", result: { section: "40(5)", otherKey: "40_5_farmland" } },
      { label: "ที่ดินอื่น ๆ", result: { section: "40(5)", otherKey: "40_5_land" } },
      { label: "ยานพาหนะ", result: { section: "40(5)", otherKey: "40_5_vehicle" } },
      { label: "ทรัพย์สินอื่น", result: { section: "40(5)", otherKey: "40_5_other" } },
    ] },
  { id: "interest", label: "ฉันได้ดอกเบี้ยหรือเงินปันผล", example: "บัญชีเงินฝาก หุ้น กองทุน", direct: { section: "40(4)", otherKey: "40_4" } },
  { id: "royalty", label: "ฉันได้ค่าลิขสิทธิ์จากผลงาน", example: "หนังสือ เพลง ภาพถ่าย", direct: { section: "40(3)", otherKey: null } },
];

export const UNSURE = "unsure";

/** Resolve one situation. Returns null when the answer is missing or "ไม่แน่ใจ" (never guess). */
export function classifySituation(s: Situation, answer: string | undefined): Classification | null {
  if (s.direct) return s.direct;
  if (answer === undefined || answer === UNSURE) return null;
  return s.options?.[Number(answer)]?.result ?? null;
}

export function classifyIncome(selected: string[], answers: Record<string, string>) {
  const classified: { situation: Situation; result: Classification }[] = [];
  const unresolved: Situation[] = [];
  for (const id of selected) {
    const s = SITUATIONS.find((x) => x.id === id);
    if (!s) continue;
    const r = classifySituation(s, answers[id]);
    if (r) classified.push({ situation: s, result: r });
    else unresolved.push(s);
  }
  return { classified, unresolved };
}

// ---------------- Deductions ----------------
export type Answer = "yes" | "no" | "unsure";
export type DeductionRule = {
  name: string; // must match the names used by computeSummary in tax.ts
  category: string;
  plain: string;
  questions: { id: string; text: string }[];
  evidence: string[];
  meta: RuleMeta;
};

export const DEDUCTION_CATEGORIES = [
  { id: "personal", title: "ส่วนตัว", tint: "blue" },
  { id: "family", title: "ครอบครัว", tint: "blue" },
  { id: "insurance", title: "ประกัน", tint: "green" },
  { id: "investment", title: "การลงทุนและการออม", tint: "purple" },
  { id: "donation", title: "เงินบริจาค", tint: "pink" },
  { id: "other", title: "อื่น ๆ", tint: "orange" },
];

export const DEDUCTION_RULES: DeductionRule[] = [
  { name: "ค่าลดหย่อนส่วนตัว", category: "personal", plain: "ค่าลดหย่อนพื้นฐานของผู้มีเงินได้", questions: [], evidence: ["ไม่ต้องใช้เอกสารเพิ่มเติม"], meta: pending() },
  { name: "คู่สมรสไม่มีเงินได้", category: "family", plain: "กรณีคู่สมรสไม่มีรายได้ของตัวเอง",
    questions: [{ id: "registered", text: "จดทะเบียนสมรสถูกต้องตามกฎหมายหรือไม่?" }, { id: "noIncome", text: "คู่สมรสไม่มีเงินได้เลยตลอดปีภาษีใช่หรือไม่?" }],
    evidence: ["ข้อมูลการจดทะเบียนสมรส (ตรวจดูเอง ไม่ต้องอัปโหลด)"], meta: pending() },
  { name: "บุตร", category: "family", plain: "ลดหย่อนสำหรับบุตรตามเงื่อนไขที่กฎหมายกำหนด",
    questions: [{ id: "legal", text: "เป็นบุตรชอบด้วยกฎหมายหรือบุตรบุญธรรมใช่หรือไม่?" }, { id: "conditions", text: "บุตรเข้าเงื่อนไขอายุ/การศึกษา/รายได้ตามคู่มือปีภาษีนี้หรือไม่?" }],
    evidence: ["ปีเกิดและจำนวนบุตร", "ข้อมูลสถานะการศึกษาของบุตร (ถ้าเกี่ยวข้อง)"], meta: pending() },
  { name: "บิดามารดา", category: "family", plain: "ลดหย่อนสำหรับการอุปการะเลี้ยงดูพ่อแม่",
    questions: [{ id: "age", text: "พ่อหรือแม่ที่จะใช้สิทธิ มีอายุและรายได้เข้าเงื่อนไขตามคู่มือปีภาษีนี้หรือไม่?" }, { id: "noSibling", text: "ไม่มีพี่น้องคนอื่นใช้สิทธิสำหรับพ่อแม่คนเดียวกันใช่หรือไม่?" }],
    evidence: ["อายุและรายได้ของพ่อแม่", "แบบรับรองการเป็นผู้อุปการะเลี้ยงดู (ตามแบบที่กรมสรรพากรกำหนด)"], meta: pending() },
  { name: "ประกันชีวิต", category: "insurance", plain: "เบี้ยประกันชีวิตที่จ่ายในปีภาษี",
    questions: [{ id: "policy", text: "กรมธรรม์เข้าเงื่อนไข (เช่น ระยะเวลาคุ้มครอง) ตามคู่มือปีภาษีนี้หรือไม่?" }, { id: "paid", text: "จ่ายเบี้ยเองภายในปีภาษีที่เลือกใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองการชำระเบี้ยประกันจากบริษัทประกัน"], meta: pending() },
  { name: "ประกันสุขภาพ", category: "insurance", plain: "เบี้ยประกันสุขภาพของตัวเอง",
    questions: [{ id: "self", text: "เป็นประกันสุขภาพของตัวคุณเองใช่หรือไม่?" }, { id: "paid", text: "จ่ายเบี้ยเองภายในปีภาษีที่เลือกใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองการชำระเบี้ยประกันสุขภาพ"], meta: pending() },
  { name: "ประกันสังคม", category: "insurance", plain: "เงินสมทบกองทุนประกันสังคมที่คุณจ่าย",
    questions: [{ id: "insured", text: "คุณจ่ายเงินสมทบในฐานะผู้ประกันตนในปีภาษีนี้ใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) หรือหลักฐานการจ่ายเงินสมทบ"], meta: pending() },
  { name: "กองทุน SSF / RMF", category: "investment", plain: "ซื้อหน่วยลงทุนกองทุนเพื่อการออม/เลี้ยงชีพ",
    questions: [{ id: "eligibleYear", text: "กองทุนประเภทนี้ยังใช้ลดหย่อนได้ในปีภาษีที่เลือกหรือไม่?" }, { id: "hold", text: "คุณถือครองหน่วยลงทุนตามเงื่อนไขของกองทุนใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองการซื้อหน่วยลงทุนจาก บลจ."], meta: pending() },
  { name: "กองทุนสำรองเลี้ยงชีพ", category: "investment", plain: "เงินสะสมเข้ากองทุนสำรองเลี้ยงชีพผ่านนายจ้าง",
    questions: [{ id: "member", text: "คุณเป็นสมาชิกกองทุนสำรองเลี้ยงชีพและจ่ายเงินสะสมในปีนี้ใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) ที่แสดงยอดเงินสะสม"], meta: pending() },
  { name: "เงินบริจาค", category: "donation", plain: "เงินบริจาคให้หน่วยงานที่มีสิทธิรับบริจาคตามกฎหมาย",
    questions: [{ id: "recipient", text: "ผู้รับบริจาคเป็นหน่วยงานที่กรมสรรพากรรับรองใช่หรือไม่?" }, { id: "record", text: "มีหลักฐานการบริจาค หรือข้อมูลอยู่ในระบบ e-Donation ใช่หรือไม่?" }],
    evidence: ["ใบอนุโมทนาบัตร/ใบเสร็จรับเงินบริจาค หรือข้อมูลในระบบ e-Donation"], meta: pending() },
  { name: "ดอกเบี้ยเงินกู้บ้าน", category: "other", plain: "ดอกเบี้ยเงินกู้เพื่อซื้อหรือสร้างที่อยู่อาศัย",
    questions: [{ id: "purpose", text: "เป็นเงินกู้เพื่อซื้อ/สร้างที่อยู่อาศัยใช่หรือไม่?" }, { id: "borrower", text: "คุณมีชื่อเป็นผู้กู้ในสัญญาใช่หรือไม่?" }],
    evidence: ["หนังสือรับรองดอกเบี้ยเงินกู้จากธนาคาร"], meta: pending() },
  { name: "ค่าใช้จ่ายเพื่อการศึกษา", category: "other", plain: "ค่าลดหย่อนเกี่ยวกับการศึกษา (ต้องยืนยันว่ามีสิทธิในปีที่เลือก)",
    questions: [{ id: "eligibleYear", text: "คุณยืนยันจากแหล่งทางการได้ว่ามีรายการนี้ในปีภาษีที่เลือกหรือไม่?" }],
    evidence: ["ประกาศหรือคู่มือทางการที่ระบุรายการนี้"], meta: pending() },
];

export type EligibilityStatus = "ready" | "needs-check" | "not-eligible";
export function eligibilityStatus(rule: DeductionRule, answers: Record<string, Answer> | undefined): EligibilityStatus {
  if (rule.questions.length === 0) return "ready";
  const vals = rule.questions.map((q) => answers?.[q.id]);
  if (vals.includes("no")) return "not-eligible";
  if (vals.every((v) => v === "yes")) return "ready";
  return "needs-check"; // unanswered or "ไม่แน่ใจ"
}
export const ELIGIBILITY_LABEL: Record<EligibilityStatus, string> = {
  ready: "ข้อมูลเบื้องต้นครบ (นับในตัวอย่างคำนวณ)",
  "needs-check": "ต้องตรวจสอบเพิ่ม (ยังไม่นับ)",
  "not-eligible": "อาจไม่เข้าเงื่อนไข (ยังไม่นับ)",
};

/** Only deductions whose eligibility facts are all confirmed are passed to the calculator. */
export function countedDeductions(selected: string[], eligibility: Record<string, Record<string, Answer>> = {}) {
  return selected.filter((n) => {
    const rule = DEDUCTION_RULES.find((r) => r.name === n);
    return rule ? eligibilityStatus(rule, eligibility[n]) === "ready" : false;
  });
}
