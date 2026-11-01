import type { TaxData } from './tax-data';
import { computeSummary, toAmount } from './tax';
import { DEDUCTION_ITEMS, INCOME_CATEGORIES, OTHER_INCOME_TYPES, getRules, resolveSource } from './tax-rules';

export type CalculationResult = ReturnType<typeof computeSummary>;
export type DocumentItem = { id: string; label: string; reason: string; pending: boolean };
export type ReportStatus = 'empty' | 'invalid' | 'year-blocked' | 'incomplete' | 'estimate';
const filled = (v?: string) => String(v ?? '').trim() !== '';

/** A view of current inputs and the calculator result, never a cached second calculation. */
export function buildTaxReport(data: TaxData, result: CalculationResult) {
  const rules = getRules(data.taxYear);
  const issues: string[] = [];
  const categories = new Set(data.incomeCategories ?? []);
  if (filled(data.monthlySalary) || toAmount(data.bonus) > 0) categories.add('40_1');
  for (const s of data.incomeSources ?? []) categories.add(s.category);
  const labels = [...categories].map(id => {
    const c = INCOME_CATEGORIES.find(x => x.id === id);
    return c ? `${c.section} ${c.title}` : `${id} (รอตรวจสอบ)`;
  });
  if (categories.has('40_1') && !filled(data.monthlySalary) && !filled(data.bonus)) issues.push('ยังไม่ได้กรอกยอดเงินได้ 40(1) ระบุ 0 หากไม่มี');
  for (const s of data.incomeSources ?? []) {
    const resolved = resolveSource(s.category, s.answers);
    if (!filled(s.gross)) issues.push('มีรายการรายได้ที่ยังไม่ได้กรอกยอด ระบุ 0 หากไม่มี');
    if (resolved.status !== 'ok') issues.push('ยังตอบคำถามจัดประเภทเงินได้ไม่ครบหรือไม่แน่ใจ');
    if (resolved.key === 'actual' && !filled(s.actualCost)) issues.push('ยังไม่ได้กรอกค่าใช้จ่ายจริง ระบุ 0 หากไม่มี');
    if (resolved.excluded) issues.push('มีรายได้ที่เลือกไม่นำมารวม ระบบยังไม่คำนวณภาษีส่วนนั้น');
    if (resolved.key && OTHER_INCOME_TYPES[resolved.key]?.pending) issues.push('มีประเภทเงินได้ที่ยังรองรับไม่ครบ');
    if (toAmount(s.actualCost) > toAmount(s.gross)) issues.push('ค่าใช้จ่ายมากกว่ารายได้ ต้องตรวจสอบกรณีขาดทุน');
  }
  for (const id of categories) {
    if (id !== '40_1' && !(data.incomeSources ?? []).some(s => s.category === id)) issues.push('มีหมวดรายได้ที่เลือกแต่ยังไม่มีรายการ');
  }
  if (!(data.incomeSources?.length) && toAmount(data.otherIncome) > 0) {
    labels.push('รายได้อื่น (ข้อมูลเดิม)');
    if (!data.otherIncomeType) issues.push('รายได้อื่นจากข้อมูลเดิมยังไม่ได้ยืนยันประเภท');
  }
  for (const name of data.selectedDeductions) {
    const item = DEDUCTION_ITEMS.find(x => x.name === name);
    if (item?.auto) continue;
    if (!item || result.deductionStatus[name] === 'pending' || (item.facts.length > 0 && !data.deductionFacts)) issues.push(`${name}: รอยืนยันเงื่อนไข`);
    if (!filled(data.deductionAmounts[name])) issues.push(`${name}: ยังไม่ได้กรอกยอด`);
    if (item && (item.conditionsStatus === 'pending' || item.limitStatus === 'pending')) issues.push(`${name}: กฎหรือเงื่อนไขรอตรวจสอบ`);
  }
  const uniqueIssues = [...new Set(issues)];
  const status: ReportStatus = result.yearBlocked ? 'year-blocked' : result.hasErrors ? 'invalid' :
    uniqueIssues.length ? 'incomplete' : result.annualIncome <= 0 ? 'empty' : 'estimate';
  const canShowAmounts = !result.yearBlocked && !result.hasErrors && result.annualIncome > 0;
  return { result, rules, categories: labels, issues: uniqueIssues, status, canShowAmounts,
    sourceLabel: data.source === 'sample' ? 'ข้อมูลตัวอย่างที่ระบบเตรียมไว้' : data.source === 'empty' ? 'ยังไม่มีข้อมูล' : 'ข้อมูลทดลองที่คุณกรอก (อาจมีข้อมูลตัวอย่างเดิมที่ยังไม่ได้แก้)',
    documents: buildDocumentChecklist(data),
  };
}

/** Checklist suggestions, not legal requirements. IDs bind checkmarks to current facts/year. */
export function buildDocumentChecklist(data: TaxData): DocumentItem[] {
  const docs: DocumentItem[] = [];
  const add = (context: unknown, label: string, reason: string, pending = false) => {
    docs.push({ id: JSON.stringify([data.taxYear, context, label]), label, reason, pending });
  };
  if ((data.incomeCategories ?? []).includes('40_1') || filled(data.monthlySalary) || toAmount(data.bonus) > 0 || toAmount(data.withheldTax) > 0) {
    const context = ['40_1', data.monthlySalary, data.bonus, data.withheldTax];
    add(context, 'ข้อมูลเงินเดือนและโบนัสรวมทั้งปี', 'สำหรับเงินได้ 40(1)');
    add(context, 'หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) หากมี', 'ตรวจยอดเงินได้และภาษีที่ถูกหักจากเงินเดือน');
  }
  for (const s of data.incomeSources ?? []) {
    const c = INCOME_CATEGORIES.find(x => x.id === s.category);
    const resolved = resolveSource(s.category, s.answers);
    const reason = c ? `${c.section} ${c.title}${resolved.excluded ? ' · เลือกไม่นำมารวม' : ''}` : 'รายได้ที่ยังจัดประเภทไม่ได้';
    add(s, 'เอกสารรายได้และหลักฐานการรับเงิน', reason, resolved.status !== 'ok' || resolved.excluded);
    if (toAmount(s.withheld) > 0) add(s, 'หนังสือรับรองภาษีหัก ณ ที่จ่ายของรายได้นี้ หากมี', reason);
    if (resolved.key === 'actual' || resolved.status !== 'ok') add(s, 'หลักฐานค่าใช้จ่ายและข้อมูลวิธีหักค่าใช้จ่ายที่ควรตรวจสอบ', reason, resolved.status !== 'ok');
  }
  if (!data.incomeSources?.length && toAmount(data.otherIncome) > 0) add(['legacy', data.otherIncome, data.otherIncomeType], 'เอกสารรายได้และข้อมูลเพื่อยืนยันประเภทเงินได้', 'รายได้อื่นจากข้อมูลเดิม', true);
  for (const name of data.selectedDeductions) {
    const item = DEDUCTION_ITEMS.find(x => x.name === name);
    if (!item || item.auto) continue;
    const answers = data.deductionFacts?.[name] ?? {};
    const pending = !getRules(data.taxYear).allVerified || item.conditionsStatus === 'pending' || item.limitStatus === 'pending' || item.facts.some(f => answers[f.id] !== 'yes');
    for (const evidence of item.evidence) add([name, data.deductionAmounts[name], answers], evidence, `${name} · ${pending ? 'ตรวจเงื่อนไขก่อนใช้สิทธิ' : 'ตรวจหลักฐานก่อนใช้สิทธิ'}`, pending);
  }
  return docs;
}