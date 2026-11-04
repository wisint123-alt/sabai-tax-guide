// Deterministic family-deduction calculator. Amounts come only from tax-rules.ts values
// for the selected year; users answer facts and never type the deduction amount.
// Conditions follow the RD PND.90 2568 guide as summarised in DEDUCTION_ITEMS; still "รอตรวจสอบ".
export type Ans = "yes" | "no" | "unsure" | "";
export type Child = {
  id: string;
  relation: "own" | "spouse" | "adopted" | "";
  birthYear: string; // พ.ศ.
  studying: Ans; // higher education (only asked for age 20-25)
  lowIncome: Ans; // assessable income in the prior year < 30,000
  supported: Ans; // under the taxpayer's care
};
export type Status = "eligible" | "pending" | "ineligible";
export type ChildResult = { id: string; order: number | null; age: number | null; status: Status; amount: number; reasons: string[] };

export const newChild = (): Child => ({ id: `c-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, relation: "", birthYear: "", studying: "", lowIncome: "", supported: "" });

const yearOk = (y: string) => /^\d{4}$/.test(y) && Number(y) >= 2400 && Number(y) <= 2700;

/** Evaluates each child. v = rule values for the year (child, child_extra). */
export function evaluateChildren(children: Child[], taxYear: string, v: Record<string, number>) {
  const ty = Number(taxYear);
  const base = v["child"] ?? 0, extra = v["child_extra"] ?? 0;
  // Birth order counts every own (legal) child, eligible or not, oldest first; ties keep entry order.
  const own = children.map((c, i) => ({ c, i })).filter((x) => x.c.relation === "own");
  const orderUnknown = own.some((x) => !yearOk(x.c.birthYear));
  const ordered = [...own].sort((a, b) => Number(a.c.birthYear) - Number(b.c.birthYear) || a.i - b.i);
  const orderOf = new Map(ordered.map((x, k) => [x.c.id, k + 1]));

  const res: ChildResult[] = children.map((c) => {
    const reasons: string[] = [];
    let status: Status = "eligible";
    const lower = (s: Status) => { if (status === "eligible" || s === "ineligible") status = s; };
    if (!c.relation) { lower("pending"); reasons.push("ยังไม่ได้เลือกความสัมพันธ์กับบุตร"); }
    if (c.relation === "spouse") { lower("pending"); reasons.push("บุตรชอบด้วยกฎหมายของคู่สมรสมีเงื่อนไขเพิ่ม (เช่น สถานะเงินได้ของคู่สมรส) ระบบยังไม่ตรวจ"); }
    let age: number | null = null;
    if (!yearOk(c.birthYear)) { lower("pending"); reasons.push("ยังไม่ได้กรอกปีเกิด (พ.ศ.) ที่ถูกต้อง"); }
    else if (Number(c.birthYear) > ty) { lower("ineligible"); reasons.push("ปีเกิดอยู่หลังปีภาษี"); }
    else {
      age = ty - Number(c.birthYear);
      if (age >= 20) {
        if (age > 25) { lower("ineligible"); reasons.push(`อายุประมาณ ${age} ปี เกิน 25 ปี (กรณีศาลสั่งเป็นคนไร้ความสามารถต้องตรวจเพิ่ม)`); }
        else if (c.studying === "yes") reasons.push(`อายุประมาณ ${age} ปี และเรียนระดับอุดมศึกษา`);
        else if (c.studying === "no") { lower("ineligible"); reasons.push(`อายุประมาณ ${age} ปี ไม่ใช่ผู้เยาว์และไม่ได้เรียนอุดมศึกษา`); }
        else { lower("pending"); reasons.push(`อายุประมาณ ${age} ปี ต้องตอบว่าเรียนระดับอุดมศึกษาหรือไม่`); }
        if (age === 20 && c.studying !== "yes") reasons.push("อายุคาบเส้น 20 ปี ขึ้นกับวันเกิดจริง ต้องตรวจสอบเพิ่มเติม");
      } else reasons.push(`อายุประมาณ ${age} ปี (ผู้เยาว์)`);
    }
    if (c.lowIncome === "no") { lower("ineligible"); reasons.push("บุตรมีเงินได้ปีก่อนตั้งแต่ 30,000 บาท"); }
    else if (c.lowIncome !== "yes") { lower("pending"); reasons.push("ต้องยืนยันว่าเงินได้ของบุตรในปีก่อนไม่ถึง 30,000 บาท"); }
    if (c.supported === "no") { lower("ineligible"); reasons.push("ไม่ได้อยู่ในความอุปการะของคุณ"); }
    else if (c.supported !== "yes") { lower("pending"); reasons.push("ต้องยืนยันว่าบุตรอยู่ในความอุปการะของคุณ"); }
    const order = orderOf.get(c.id) ?? null;
    return { id: c.id, order, age, status, amount: 0, reasons };
  });

  // Adopted children: counted only while the total counted children stays within 3.
  const ownEligible = res.filter((r, i) => children[i]?.relation !== "adopted" && r.status === "eligible").length;
  let adoptedSlots = Math.max(0, 3 - ownEligible);
  res.forEach((r, i) => {
    const c = children[i];
    if (!c) return;
    if (r.status !== "eligible") return;
    if (c.relation === "adopted") {
      if (adoptedSlots <= 0) { r.status = "ineligible"; r.reasons.push("บุตรบุญธรรมนับได้เมื่อรวมบุตรที่ใช้สิทธิไม่เกิน 3 คน"); return; }
      adoptedSlots--;
      r.amount = base; r.reasons.push("บุตรบุญธรรมได้ค่าลดหย่อนพื้นฐาน ไม่ได้สิทธิเพิ่มบุตรคนที่ 2");
      return;
    }
    r.amount = base;
    if (c.relation === "own" && r.order && r.order >= 2 && Number(c.birthYear) >= 2561) {
      if (orderUnknown) { r.reasons.push("ยังคำนวณลำดับบุตรไม่ได้ เพราะบุตรบางคนยังไม่มีปีเกิด จึงยังไม่ให้สิทธิเพิ่ม"); }
      else { r.amount += extra; r.reasons.push(`บุตรคนที่ ${r.order} เกิดตั้งแต่ปี 2561 ได้เพิ่ม ${extra.toLocaleString("th-TH")} บาท`); }
    }
  });
  const total = res.reduce((s, r) => s + r.amount, 0);
  return { results: res, total, anyPending: res.some((r) => r.status === "pending"), anyEligible: res.some((r) => r.status === "eligible") };
}

/** Overall status for a family item from its per-child or fact answers. */
export function childrenStatus(children: Child[] | undefined, taxYear: string, v: Record<string, number>): { status: Status; amount: number; pendingCount: number } {
  if (!children || children.length === 0) return { status: "pending", amount: 0, pendingCount: 0 };
  const r = evaluateChildren(children, taxYear, v);
  const status: Status = r.anyEligible ? "eligible" : r.anyPending ? "pending" : "ineligible";
  return { status, amount: r.total, pendingCount: r.results.filter((x) => x.status === "pending").length };
}

/** Parents: parents_total covers up to 4 people, so each eligible parent gets parents_total / 4. */
export function parentsAmount(count: string | undefined, v: Record<string, number>) {
  const n = Math.max(0, Math.min(4, Math.floor(Number(count) || 0)));
  return ((v["parents_total"] ?? 0) / 4) * n;
}
