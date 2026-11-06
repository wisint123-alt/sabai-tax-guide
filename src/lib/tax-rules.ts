// Configurable tax rules + questionnaire definitions. UI and engine read from here.
// To review/update a rule: edit its record (value, status, lastReviewed). No UI changes needed.
// Only rules read from the RD PND.90 tax-year 2568 instruction are "verified".
// Plain-Thai help text and eligibility questions are explanatory aids: "pending" until reviewed.
export type Verification = "verified" | "pending";
export const STATUS_LABEL: Record<Verification, string> = { verified: "ตรวจกับแหล่งทางการแล้ว", pending: "รอตรวจสอบ" };

export type RuleRecord = {
  id: string; taxYear: string; label: string; value: number; unit: "baht" | "ratio";
  sourceUrl: string; effectiveDate?: string; status: Verification; lastReviewed: string; note?: string | undefined;
};

export const SRC_2568 = "https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf";
export const LAST_REVIEWED = "2026-10-23";
const mk = (id: string, label: string, value: number, unit: "baht" | "ratio" = "baht"): Omit<RuleRecord, "taxYear"> => ({
  id, label, value, unit, sourceUrl: SRC_2568, status: "verified", lastReviewed: LAST_REVIEWED,
});

const BASE = [
  mk("pool_rate", "ค่าใช้จ่าย 40(1)(2): สัดส่วนของเงินได้", 0.5, "ratio"),
  mk("pool_cap", "ค่าใช้จ่าย 40(1)(2): เพดานรวมกัน", 100000),
  mk("personal", "ค่าลดหย่อนส่วนตัว", 60000),
  mk("spouse", "ค่าลดหย่อนคู่สมรสไม่มีเงินได้", 60000),
  mk("child", "ค่าลดหย่อนบุตร (ต่อคน)", 30000),
  mk("child_extra", "บุตรคนที่ 2 เป็นต้นไป เกิดตั้งแต่ปี 2561 (เพิ่มต่อคน)", 30000),
  mk("parents_total", "ค่าลดหย่อนบิดามารดา (30,000 ต่อคน สูงสุด 4 คน)", 120000),
  mk("life", "เบี้ยประกันชีวิต", 100000),
  mk("health", "เบี้ยประกันสุขภาพตนเอง", 25000),
  mk("life_health_total", "ประกันชีวิต+สุขภาพรวมกัน", 100000),
  mk("health_parents", "เบี้ยประกันสุขภาพบิดามารดา", 15000),
  mk("retire_total", "กองทุนกลุ่มเกษียณรวมกัน", 500000),
  mk("rmf_pct", "RMF: สัดส่วนของเงินได้", 0.3, "ratio"),
  mk("home_interest", "ดอกเบี้ยเงินกู้ที่อยู่อาศัย", 100000),
  mk("donation_pct", "เงินบริจาค: สัดส่วนของเงินได้หลังหักค่าใช้จ่ายและค่าลดหย่อน", 0.1, "ratio"),
  mk("pregnancy", "ค่าฝากครรภ์และคลอดบุตร", 60000),
  mk("alt_rate", "วิธี 0.5%: อัตรา", 0.005, "ratio"),
  mk("alt_min", "วิธี 0.5%: เปรียบเทียบเมื่อเงินได้ 40(2)-(8) ตั้งแต่", 120000),
  mk("alt_ignore", "วิธี 0.5%: ถ้าไม่เกินจำนวนนี้ ใช้วิธีเงินได้สุทธิ", 5000),
  mk("exp_40_5_building", "เหมา 40(5) บ้าน/อาคาร/แพ", 0.3, "ratio"),
  mk("exp_40_5_farmland", "เหมา 40(5) ที่ดินเกษตร", 0.2, "ratio"),
  mk("exp_40_5_land", "เหมา 40(5) ที่ดินอื่น", 0.15, "ratio"),
  mk("exp_40_5_vehicle", "เหมา 40(5) ยานพาหนะ", 0.3, "ratio"),
  mk("exp_40_5_other", "เหมา 40(5) ทรัพย์สินอื่น", 0.1, "ratio"),
  mk("exp_40_6_medical", "เหมา 40(6) โรคศิลปะ/ประณีตศิลปกรรม", 0.6, "ratio"),
  mk("exp_40_6_other", "เหมา 40(6) กฎหมาย/วิศวกรรม/สถาปัตย์/บัญชี", 0.3, "ratio"),
  mk("exp_40_7", "เหมา 40(7) รับเหมาจัดหาสัมภาระ", 0.6, "ratio"),
  mk("exp_40_8_flat60", "เหมา 40(8) ขายของที่ไม่ได้ผลิต (ตารางที่ 2)", 0.6, "ratio"),
];

export const BRACKETS_2568 = [
  { upTo: 150000, rate: 0 }, { upTo: 300000, rate: 0.05 }, { upTo: 500000, rate: 0.1 }, { upTo: 750000, rate: 0.15 },
  { upTo: 1000000, rate: 0.2 }, { upTo: 2000000, rate: 0.25 }, { upTo: 5000000, rate: 0.3 }, { upTo: Infinity, rate: 0.35 },
];

const build = (year: string, reviewed: boolean): RuleRecord[] =>
  BASE.map((b) => ({
    ...b, taxYear: year, status: reviewed ? b.status : ("pending" as Verification),
    note: reviewed ? b.note : `ยังไม่มีคู่มือปีภาษี ${year} จากกรมสรรพากร ใช้ค่าอ้างอิงปี 2568 (รอตรวจสอบ)`,
  }));
export const RULESETS: Record<string, RuleRecord[]> = { "2568": build("2568", true), "2569": build("2569", false) };

export function getRules(year?: string) {
  const known = !!year && year in RULESETS;
  const key = known ? (year as string) : "2568";
  const records = (RULESETS[key] ?? []).map((r) => (known ? r : { ...r, status: "pending" as Verification }));
  const v: Record<string, number> = {};
  for (const r of records) v[r.id] = r.value;
  const pending = records.filter((r) => r.status === "pending").length;
  return { year: key, requestedYear: year, fallback: !known, records, v, pending, allVerified: pending === 0, brackets: BRACKETS_2568, lastReviewed: LAST_REVIEWED, sourceUrl: SRC_2568 };
}

// ---------- Income types (expense treatment) ----------
export type IncomeKind = "pool" | "none" | "flat" | "actual";
export type IncomeType = { label: string; kind: IncomeKind; rateRule?: string; pending?: boolean };
export const OTHER_INCOME_TYPES: Record<string, IncomeType> = {
  "40_2": { label: "40(2) รับจ้างทั่วไป (หักเหมา 50% รวมกับเงินเดือนไม่เกิน 100,000)", kind: "pool" },
  "40_3": { label: "40(3) ลิขสิทธิ์/เงินรายปี (ยังไม่รองรับการหักค่าใช้จ่าย)", kind: "none", pending: true },
  "40_4": { label: "40(4) ดอกเบี้ย/ปันผล (หักค่าใช้จ่ายไม่ได้)", kind: "none" },
  "40_5_building": { label: "40(5) เช่าบ้าน/อาคาร/แพ (เหมา 30%)", kind: "flat", rateRule: "exp_40_5_building" },
  "40_5_farmland": { label: "40(5) เช่าที่ดินเกษตร (เหมา 20%)", kind: "flat", rateRule: "exp_40_5_farmland" },
  "40_5_land": { label: "40(5) เช่าที่ดินอื่น (เหมา 15%)", kind: "flat", rateRule: "exp_40_5_land" },
  "40_5_vehicle": { label: "40(5) เช่ายานพาหนะ (เหมา 30%)", kind: "flat", rateRule: "exp_40_5_vehicle" },
  "40_5_other": { label: "40(5) เช่าทรัพย์สินอื่น (เหมา 10%)", kind: "flat", rateRule: "exp_40_5_other" },
  "40_6_medical": { label: "40(6) โรคศิลปะ/ประณีตศิลปกรรม (เหมา 60%)", kind: "flat", rateRule: "exp_40_6_medical" },
  "40_6_other": { label: "40(6) กฎหมาย/วิศวกรรม/สถาปัตย์/บัญชี (เหมา 30%)", kind: "flat", rateRule: "exp_40_6_other" },
  "40_7": { label: "40(7) รับเหมาจัดหาสัมภาระ (เหมา 60%)", kind: "flat", rateRule: "exp_40_7" },
  "40_8_flat60": { label: "40(8) ขายของที่ไม่ได้ผลิต (เหมา 60%)", kind: "flat", rateRule: "exp_40_8_flat60" },
  actual: { label: "40(5)-(8) ใช้ค่าใช้จ่ายจริง", kind: "actual" },
};

// ---------- Income questionnaire ----------
export type Opt = { value: string; label: string; key?: string; redirect?: string; message?: string; exclude?: boolean };
export type Question = { id: string; text: string; options: Opt[] };
export type IncomeCategory = { id: string; section: string; title: string; plain: string; examples: string; questions: Question[] };
export type IncomeSource = { id: string; category: string; answers: Record<string, string>; gross: string; actualCost: string; withheld: string };

const UNSURE: Opt = { value: "unsure", label: "ไม่แน่ใจ", message: "ยังจัดประเภทไม่ได้ ระบบจะนับรายได้นี้โดยยังไม่หักค่าใช้จ่าย และติดป้าย “รอตรวจสอบ” ผลอาจสูงกว่าจริง ลองตอบคำถามใหม่หรือสอบถามกรมสรรพากร" };
const MODE: Question = {
  id: "mode", text: "ต้องการหักค่าใช้จ่ายแบบไหน",
  options: [
    { value: "flat", label: "เหมาตามอัตราที่ระบบแสดง (ไม่ต้องใช้หลักฐานต้นทุน)" },
    { value: "actual", label: "ตามจริง (มีหลักฐานต้นทุน)" }, UNSURE,
  ],
};
export const INCOME_CATEGORIES: IncomeCategory[] = [
  { id: "40_1", section: "40(1)", title: "เงินเดือน ค่าจ้างประจำ", plain: "เงินที่ได้จากการเป็นลูกจ้างหรือพนักงานของนายจ้าง", examples: "เงินเดือน โบนัส ค่าล่วงเวลา เบี้ยเลี้ยง บำนาญ", questions: [] },
  { id: "40_2", section: "40(2)", title: "รับจ้างทำงานให้ผู้อื่น", plain: "ได้เงินจากการรับทำงานให้ โดยไม่ได้เป็นลูกจ้างประจำและไม่ได้ทำเป็นธุรกิจของตัวเอง", examples: "ค่านายหน้า ค่าเบี้ยประชุม ค่าจ้างทำงานเป็นครั้งๆ", questions: [
    { id: "kind", text: "งานที่ได้เงินนี้ใกล้เคียงข้อไหนที่สุด", options: [
      { value: "job", label: "รับจ้าง/ค่านายหน้า/เบี้ยประชุม ไม่ได้ทำเป็นธุรกิจ", key: "40_2" },
      { value: "emp", label: "เป็นลูกจ้างประจำได้เงินเดือน", redirect: "40_1", message: "รายได้แบบนี้ควรตอบในหมวด 40(1) เงินเดือน" },
      { value: "prof", label: "วิชาชีพอิสระ (เช่น แพทย์ ทนายความ วิศวกร)", redirect: "40_6", message: "รายได้แบบนี้ควรตอบในหมวด 40(6) วิชาชีพอิสระ" },
      { value: "biz", label: "ขายของหรือทำธุรกิจ", redirect: "40_8", message: "รายได้แบบนี้ควรตอบในหมวด 40(8) ธุรกิจ" }, UNSURE] }] },
  { id: "40_3", section: "40(3)", title: "ค่าลิขสิทธิ์ เงินรายปี", plain: "เงินจากสิทธิที่คุณเป็นเจ้าของ หรือเงินที่ได้เป็นงวดๆ ตามสิทธิ", examples: "ค่าลิขสิทธิ์หนังสือ ซอฟต์แวร์ เพลง ค่ากู๊ดวิลล์ เงินรายปี", questions: [
    { id: "kind", text: "รายได้นี้เป็นแบบไหน", options: [
      { value: "royalty", label: "ค่าลิขสิทธิ์ ค่ากู๊ดวิลล์ หรือเงินรายปี", key: "40_3" }, UNSURE] }] },
  { id: "40_4", section: "40(4)", title: "ดอกเบี้ย เงินปันผล", plain: "เงินที่ได้จากเงินฝาก หุ้น หุ้นกู้ หรือกองทุน", examples: "ดอกเบี้ยเงินฝาก เงินปันผลหุ้น กำไรจากกองทุน", questions: [
    { id: "kind", text: "รายได้นี้เป็นแบบไหน", options: [
      { value: "int", label: "ดอกเบี้ย เงินปันผล หรือกำไรจากกองทุน", key: "40_4" }, UNSURE] },
    { id: "merge", text: "คุณจะนำรายได้นี้มารวมคำนวณภาษีหรือไม่ (บางกรณีเลือกเสียภาษีอัตราคงที่แทนได้)", options: [
      { value: "yes", label: "นำมารวมคำนวณ" },
      { value: "no", label: "ไม่นำมารวม (เสียภาษีอัตราคงที่ที่ถูกหักไว้แล้ว)", exclude: true }, UNSURE] }] },
  { id: "40_5", section: "40(5)", title: "ค่าเช่า", plain: "เงินที่ได้จากการให้เช่าทรัพย์สิน", examples: "ค่าเช่าบ้าน คอนโด ที่ดิน รถ", questions: [
    { id: "kind", text: "ให้เช่าทรัพย์สินประเภทไหน", options: [
      { value: "building", label: "บ้าน/อาคาร/สิ่งปลูกสร้าง/แพ", key: "40_5_building" },
      { value: "farmland", label: "ที่ดินเพื่อเกษตรกรรม", key: "40_5_farmland" },
      { value: "land", label: "ที่ดินอื่น", key: "40_5_land" },
      { value: "vehicle", label: "ยานพาหนะ", key: "40_5_vehicle" },
      { value: "other", label: "ทรัพย์สินอื่น", key: "40_5_other" }, UNSURE] }, MODE] },
  { id: "40_6", section: "40(6)", title: "วิชาชีพอิสระ", plain: "ทำงานวิชาชีพของตัวเองและรับเงินจากลูกค้า/ผู้ป่วย ไม่ได้เป็นลูกจ้าง", examples: "แพทย์ ทนายความ วิศวกร สถาปนิก นักบัญชี ศิลปิน", questions: [
    { id: "kind", text: "วิชาชีพของคุณคือข้อไหน", options: [
      { value: "medical", label: "การประกอบโรคศิลปะ (เช่น แพทย์) หรือประณีตศิลปกรรม", key: "40_6_medical" },
      { value: "legal", label: "กฎหมาย วิศวกรรม สถาปัตยกรรม หรือการบัญชี", key: "40_6_other" },
      { value: "otherprof", label: "วิชาชีพอื่น", key: "check_table" }, UNSURE] }, MODE] },
  { id: "40_7", section: "40(7)", title: "รับเหมา (จัดหาของเองด้วย)", plain: "รับงานเหมาและจัดหาวัสดุหรือสัมภาระส่วนสำคัญเองด้วย", examples: "ผู้รับเหมาก่อสร้างที่ซื้อวัสดุเอง", questions: [
    { id: "kind", text: "คุณจัดหาวัสดุหรือสัมภาระส่วนสำคัญเองด้วยหรือไม่", options: [
      { value: "yes", label: "ใช่ จัดหาวัสดุเอง", key: "40_7" },
      { value: "labor", label: "ไม่ใช่ รับเฉพาะค่าแรง", redirect: "40_2", message: "รับเฉพาะค่าแรงอาจเป็นหมวด 40(2) ลองตอบในหมวดนั้น" }, UNSURE] }, MODE] },
  { id: "40_8", section: "40(8)", title: "ธุรกิจ ขายของ ผลิต", plain: "ทำธุรกิจ ขายของ ผลิต ขนส่ง หรือเกษตร เป็นของตัวเอง", examples: "ขายของออนไลน์ ร้านอาหาร ผลิตสินค้าขาย ทำเกษตร", questions: [
    { id: "kind", text: "ธุรกิจของคุณเป็นแบบไหน", options: [
      { value: "resell", label: "ซื้อสินค้ามาขายต่อ (ไม่ได้ผลิตเอง)", key: "40_8_flat60" },
      { value: "other", label: "ผลิตเอง บริการ ร้านอาหาร ขนส่ง หรืออื่นๆ", key: "check_table" }, UNSURE] }, MODE] },
];

export type Resolution = { status: "ok" | "ask" | "redirect" | "unsure"; key: string | null; excluded: boolean; message?: string | undefined; redirect?: string | undefined; shown: number };
export function resolveSource(categoryId: string, answers: Record<string, string> = {}): Resolution {
  const cat = INCOME_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return { status: "unsure", key: null, excluded: false, message: "ไม่พบหมวดรายได้", shown: 0 };
  let key: string | null = null; let excluded = false; let shown = 0;
  for (const q of cat.questions) {
    shown++;
    const opt = q.options.find((o) => o.value === answers[q.id]);
    if (!opt) return { status: "ask", key, excluded, shown };
    if (opt.redirect) return { status: "redirect", key: null, excluded, message: opt.message, redirect: opt.redirect, shown };
    if (opt.value === "unsure") return { status: "unsure", key: null, excluded, message: opt.message, shown };
    if (opt.exclude) excluded = true;
    if (q.id === "mode") {
      if (opt.value === "actual") key = "actual";
      else if (key === "check_table") return { status: "unsure", key: null, excluded, message: "ประเภทนี้ยังไม่มีอัตราเหมาที่ยืนยันในระบบ เลือก “ตามจริง” หรือตรวจตารางของกรมสรรพากรก่อน", shown };
    } else if (opt.key) key = opt.key;
  }
  return { status: key ? "ok" : "unsure", key, excluded, shown };
}
export const newSource = (category: string): IncomeSource => ({ id: `${category}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, category, answers: {}, gross: "", actualCost: "", withheld: "" });

// ---------- Deductions ----------
export type Fact = { id: string; text: string };
export type DeductionItem = {
  name: string; group: string; plain: string; limitText: string; cap?: string; facts: Fact[]; evidence: string[];
  limitStatus: Verification; conditionsStatus: Verification; auto?: boolean;
};
export const DEDUCTION_GROUPS = [
  { id: "personal", title: "ส่วนตัว" }, { id: "family", title: "ครอบครัว" }, { id: "insurance", title: "ประกันและสุขภาพ" },
  { id: "investment", title: "การลงทุน" }, { id: "donation", title: "บริจาค" }, { id: "other", title: "อื่นๆ" },
];
const f = (id: string, text: string): Fact => ({ id, text });
const EV = {
  policy: ["หนังสือรับรองเบี้ยประกันหรือใบเสร็จจากบริษัทประกัน", "ข้อมูลกรมธรรม์ (ชื่อผู้เอาประกัน ระยะเวลาคุ้มครอง)"],
};
export const DEDUCTION_ITEMS: DeductionItem[] = [
  { name: "ค่าลดหย่อนส่วนตัว", group: "personal", plain: "ผู้เสียภาษีทุกคนได้รับ ระบบใส่ให้อัตโนมัติ", limitText: "คงที่ตามกฎของปีภาษี", cap: "personal", facts: [], evidence: [], limitStatus: "verified", conditionsStatus: "verified", auto: true },
  { name: "คู่สมรสไม่มีเงินได้", group: "family", plain: "ลดหย่อนให้คู่สมรสที่ไม่มีรายได้ (ถ้าต่างฝ่ายต่างมีเงินได้ จะไม่ได้ค่าลดหย่อนคู่สมรส)", limitText: "สูงสุด 60,000 บาท", cap: "spouse", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("legal", "คุณและคู่สมรสเป็นสามีภรรยากันตามกฎหมายใช่หรือไม่"), f("noinc", "คู่สมรสไม่มีเงินได้ในปีภาษีนี้ใช่หรือไม่")], evidence: ["ข้อมูลสถานะสมรส", "ข้อมูลว่าคู่สมรสไม่มีเงินได้ในปีนั้น"] },
  { name: "บุตร", group: "family", plain: "ลดหย่อนสำหรับบุตรที่คุณอุปการะ ใส่ยอดรวมของทุกคนที่เข้าเงื่อนไข", limitText: "30,000 บาทต่อคน บุตรคนที่ 2 เป็นต้นไปที่เกิดตั้งแต่ปี 2561 เพิ่มอีก 30,000 (นับลำดับบุตรทุกคน) ระบบยังไม่นับจำนวนคนและยังไม่ตรวจเงื่อนไขบุตรบุญธรรม", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("kind", "เป็นบุตรชอบด้วยกฎหมายของคุณหรือของคู่สมรสใช่หรือไม่ (บุตรบุญธรรมมีเงื่อนไขจำนวนเพิ่ม ถ้าไม่แน่ใจให้เลือก ไม่แน่ใจ)"), f("age", "บุตรเป็นผู้เยาว์ หรืออายุไม่เกิน 25 ปีและเรียนระดับอุดมศึกษา (หรือศาลสั่งเป็นคนไร้ความสามารถ/เสมือนไร้ความสามารถ) และอยู่ในความอุปการะของคุณใช่หรือไม่"), f("inc", "บุตรมีเงินได้พึงประเมินในปีภาษีที่ล่วงมาแล้ว (ปีก่อนหน้า) ไม่ถึง 30,000 บาทใช่หรือไม่")], evidence: ["ข้อมูลอายุและสถานะการเรียนของบุตร", "ข้อมูลเงินได้ของบุตรในปีก่อนหน้า"] },
  { name: "บิดามารดา", group: "family", plain: "ลดหย่อนสำหรับพ่อแม่ที่คุณเลี้ยงดู", limitText: "30,000 บาทต่อคน บิดามารดาของคู่สมรสนับได้เมื่อคู่สมรสไม่มีเงินได้ รวมสูงสุด 4 คน = 120,000 บาท", cap: "parents_total", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("age", "บิดาหรือมารดาอายุ 60 ปีขึ้นไปใช่หรือไม่"), f("inc", "ไม่มีเงินได้พึงประเมินในปีภาษีนี้ตั้งแต่ 30,000 บาทขึ้นไปใช่หรือไม่"), f("care", "อยู่ในความอุปการะเลี้ยงดูของคุณใช่หรือไม่"), f("legal", "คุณหรือคู่สมรสเป็นบุตรชอบด้วยกฎหมายของท่านใช่หรือไม่ (บุตรบุญธรรมไม่ได้สิทธิ)")], evidence: ["ข้อมูลอายุและเงินได้ของบิดามารดา", "แบบ ล.ย.03 กรณีพี่น้องหลายคนเลี้ยงดูบิดามารดาคนเดียวกัน"] },
  { name: "อุปการะผู้พิการหรือทุพพลภาพ", group: "family", plain: "ลดหย่อนสำหรับการอุปการะเลี้ยงดูคนพิการหรือคนทุพพลภาพ ระบบยังไม่นับยอดนี้จนกว่าจะตรวจวงเงินและเงื่อนไขกับคู่มือกรมสรรพากร", limitText: "รอตรวจสอบวงเงินกับคู่มือกรมสรรพากร (ระบบยังไม่นับในการคำนวณ)", limitStatus: "pending", conditionsStatus: "pending",
    facts: [f("card", "ผู้ที่คุณอุปการะมีบัตรประจำตัวคนพิการ หรือมีใบรับรองแพทย์ว่าทุพพลภาพใช่หรือไม่"), f("inc", "ผู้ที่คุณอุปการะมีเงินได้พึงประเมินไม่ถึง 30,000 บาทในปีภาษีนี้ใช่หรือไม่"), f("care", "คุณเป็นผู้อุปการะเลี้ยงดูจริงใช่หรือไม่")], evidence: ["สำเนาบัตรประจำตัวคนพิการ หรือใบรับรองแพทย์กรณีทุพพลภาพ (เก็บไว้เอง ไม่ต้องอัปโหลด)", "แบบ ล.ย.04 หรือหนังสือรับรองการเป็นผู้ดูแลตามที่คู่มือกำหนด"] },
  { name: "ประกันชีวิต", group: "insurance", plain: "เบี้ยประกันชีวิตของตัวคุณที่จ่ายจริงในปีภาษี", limitText: "ตามจริงไม่เกิน 100,000 บาท (ไม่รวมเบี้ยความคุ้มครองอื่นเพิ่มเติม)", cap: "life", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("paid", "คุณเป็นผู้เอาประกันและจ่ายเบี้ยจริงในปีภาษีนี้ใช่หรือไม่"), f("term", "กรมธรรม์มีกำหนดตั้งแต่ 10 ปีขึ้นไปและทำกับบริษัทประกันชีวิตที่ประกอบกิจการในประเทศไทยใช่หรือไม่"), f("rider", "ยอดที่กรอกไม่รวมเบี้ยของความคุ้มครองอื่นเพิ่มเติมใช่หรือไม่"), f("notify", "กรมธรรม์ที่เริ่มตั้งแต่ 1 ม.ค. 2563 คุณแจ้งความประสงค์ใช้สิทธิกับบริษัทประกันแล้ว (หรือมีหลักฐานการจ่ายเบี้ยสำหรับกรมธรรม์ก่อนหน้านั้น) ใช่หรือไม่")], evidence: ["หนังสือรับรองหรือใบเสร็จเบี้ยจากบริษัทประกัน", "รายละเอียดกรมธรรม์ (ระยะเวลา และเบี้ยความคุ้มครองอื่นเพิ่มเติมแยกจากเบี้ยหลัก)"] },
  { name: "ประกันสุขภาพ", group: "insurance", plain: "เบี้ยประกันสุขภาพของตัวคุณเอง", limitText: "ตามจริงไม่เกิน 25,000 บาท และรวมกับประกันชีวิตไม่เกิน 100,000 บาท", cap: "health", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("paid", "เป็นประกันสุขภาพของตัวคุณเอง จ่ายให้บริษัทประกันที่ประกอบกิจการในประเทศไทย และจ่ายจริงในปีภาษีนี้ใช่หรือไม่")], evidence: ["หนังสือรับรองหรือใบเสร็จเบี้ยประกันสุขภาพจากบริษัทประกัน"] },
  { name: "ประกันสุขภาพบิดามารดา", group: "insurance", plain: "เบี้ยประกันสุขภาพที่คุณจ่ายให้พ่อแม่", limitText: "ตามจริงไม่เกิน 15,000 บาท (บิดามารดาของคู่สมรสได้เมื่อคู่สมรสไม่มีเงินได้)", cap: "health_parents", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("inc", "บิดามารดามีเงินได้พึงประเมินในปีภาษีนี้ไม่ถึง 30,000 บาทใช่หรือไม่"), f("legal", "คุณหรือคู่สมรสเป็นบุตรชอบด้วยกฎหมายของท่านใช่หรือไม่ (บุตรบุญธรรมไม่ได้สิทธิ)"), f("paid", "คุณจ่ายเบี้ยจริงในปีภาษีนี้ให้บิดามารดาของคุณ (หรือของคู่สมรสที่ไม่มีเงินได้) ใช่หรือไม่")], evidence: ["ใบเสร็จหรือหนังสือรับรองจากบริษัทประกันที่ประกอบกิจการในประเทศไทย", "ข้อมูลเงินได้ของบิดามารดา"] },
  { name: "ประกันสังคม", group: "insurance", plain: "เงินสมทบประกันสังคมที่ถูกหักจากเงินเดือน", limitText: "ตามที่จ่ายจริงตามกฎหมายประกันสังคม (ระบบยังไม่ตั้งเพดาน)", limitStatus: "pending", conditionsStatus: "pending",
    facts: [f("paid", "ถูกหักเงินสมทบประกันสังคมจริงในปีภาษีนี้ใช่หรือไม่")], evidence: ["ยอดเงินสมทบรวมทั้งปีจากสลิปเงินเดือนหรือข้อมูลประกันสังคม"] },
  { name: "กองทุน SSF / RMF", group: "investment", plain: "เงินลงทุนในกองทุนรวมเพื่อการเลี้ยงชีพ (RMF)", limitText: "RMF ไม่เกิน 30% ของเงินได้ และกลุ่มเกษียณรวมไม่เกิน 500,000 บาท ส่วน SSF ไม่พบสิทธิซื้อใหม่ในคู่มือปี 2568", limitStatus: "pending", conditionsStatus: "pending",
    facts: [f("rmf", "เป็นกองทุน RMF ใช่หรือไม่ (SSF ยังไม่นับให้)"), f("paid", "ซื้อหน่วยลงทุนจริงในปีภาษีนี้ใช่หรือไม่"), f("hold", "ปฏิบัติตามเงื่อนไข RMF แล้วใช่หรือไม่ (ซื้ออย่างน้อยปีละครั้ง ถือไม่น้อยกว่า 5 ปี และไถ่ถอนเมื่ออายุไม่ต่ำกว่า 55 ปี)"), f("notify", "สำหรับการซื้อตั้งแต่ 1 ม.ค. 2565 คุณแจ้งความประสงค์ใช้สิทธิกับบริษัทจัดการกองทุนแล้วใช่หรือไม่")], evidence: ["หนังสือรับรองการซื้อหน่วยลงทุนจากบริษัทจัดการกองทุน"] },
  { name: "กองทุนสำรองเลี้ยงชีพ", group: "investment", plain: "เงินที่คุณสมทบเข้ากองทุนสำรองเลี้ยงชีพของที่ทำงาน", limitText: "คำนวณแบบย่อ: 10,000 บาทแรกเป็นค่าลดหย่อน ส่วนเกินไม่เกิน 490,000 และไม่เกิน 15% ของค่าจ้างเป็นเงินได้ยกเว้น รวมกลุ่มเกษียณไม่เกิน 500,000 บาท", limitStatus: "pending", conditionsStatus: "pending",
    facts: [f("paid", "คุณสมทบเข้ากองทุนจริงในปีภาษีนี้ใช่หรือไม่")], evidence: ["หนังสือรับรองยอดสะสมจากกองทุนหรือฝ่ายบุคคล"] },
  { name: "เงินบริจาค", group: "donation", plain: "เงินบริจาคให้ผู้รับที่กรมสรรพากรกำหนด", limitText: "ตามจริง รวมไม่เกิน 10% ของเงินได้หลังหักค่าใช้จ่ายและค่าลดหย่อนอื่น บางประเภท (เช่น ผ่าน e-Donation ตามที่คู่มือกำหนด) นับ 2 เท่า ระบบยังไม่รองรับ จึงนับตามยอดจริง", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("valid", "ผู้รับบริจาคอยู่ในรายชื่อที่กรมสรรพากรกำหนด และมีใบเสร็จหรือหลักฐาน e-Donation ใช่หรือไม่"), f("self", "เป็นเงินที่คุณบริจาคเอง (คู่สมรสที่ไม่มีเงินได้นำเงินที่ตนบริจาคมาหักไม่ได้) ใช่หรือไม่")], evidence: ["ใบเสร็จรับเงินบริจาค หรือข้อมูล e-Donation"] },
  { name: "ดอกเบี้ยเงินกู้บ้าน", group: "other", plain: "ดอกเบี้ยเงินกู้ซื้อหรือสร้างที่อยู่อาศัยที่คุณจ่ายจริง", limitText: "ตามจริงไม่เกิน 100,000 บาท (กู้ร่วมแบ่งตามส่วน รวมกันไม่เกิน 100,000)", cap: "home_interest", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("lender", "กู้จากผู้ให้กู้ตามที่คู่มือกำหนด เช่น ธนาคาร สหกรณ์ บริษัทประกันชีวิต ใช่หรือไม่"), f("mortgage", "จำนองอาคารหรือห้องชุดที่ซื้อ/สร้างเป็นประกันเงินกู้ใช่หรือไม่"), f("live", "ใช้อาคารหรือห้องชุดนั้นเป็นที่อยู่อาศัยในปีภาษีนี้ใช่หรือไม่"), f("paid", "จ่ายดอกเบี้ยจริงในปีภาษีนี้ใช่หรือไม่")], evidence: ["หนังสือรับรองดอกเบี้ยจากผู้ให้กู้ตามแบบที่กรมสรรพากรกำหนด"] },
  { name: "ค่าฝากครรภ์และคลอดบุตร", group: "other", plain: "ค่าฝากครรภ์และค่าคลอดบุตรของคุณหรือคู่สมรสที่จ่ายจริง", limitText: "ตามจริงไม่เกิน 60,000 บาทต่อครรภ์", cap: "pregnancy", limitStatus: "verified", conditionsStatus: "pending",
    facts: [f("paid", "เป็นค่าฝากครรภ์และคลอดบุตรของคุณหรือคู่สมรส จ่ายจริง และมีใบเสร็จจากสถานพยาบาลใช่หรือไม่")], evidence: ["ใบเสร็จจากสถานพยาบาล"] },
  { name: "ค่าใช้จ่ายเพื่อการศึกษา", group: "other", plain: "ค่าเรียนหรือค่าอบรมตามที่กฎของปีภาษีนั้นกำหนด", limitText: "ไม่พบในคู่มือปี 2568 ต้องตรวจกฎก่อนใช้", limitStatus: "pending", conditionsStatus: "pending",
    facts: [f("rule", "คุณตรวจแล้วว่ากฎของปีภาษีนี้มีสิทธินี้จริงใช่หรือไม่")], evidence: ["ใบเสร็จค่าเรียน และข้อความของกฎที่ตรวจแล้ว"] },
];

export type Eligibility = "eligible" | "ineligible" | "uncertain";
export function evaluateDeduction(name: string, facts?: Record<string, string>): Eligibility {
  const item = DEDUCTION_ITEMS.find((i) => i.name === name);
  if (!item || item.facts.length === 0) return "eligible";
  const ans = item.facts.map((x) => facts?.[x.id]);
  if (ans.some((a) => a === "no")) return "ineligible";
  return ans.every((a) => a === "yes") ? "eligible" : "uncertain";
}
