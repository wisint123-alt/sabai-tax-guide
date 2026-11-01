import { ArrowRight, CircleHelp, ClipboardList, Download, FileCheck2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTaxData } from '@/lib/tax-data';
import { buildTaxReport, type CalculationResult } from '@/lib/tax-report';
import { STATUS_LABEL } from '@/lib/tax-rules';

const money = (n: number) => new Intl.NumberFormat('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const statusLabels = { empty: 'ยังไม่มีรายได้ให้สรุป', invalid: 'ข้อมูลไม่ถูกต้อง — ไม่แสดงยอดคำนวณ', 'year-blocked': 'ปีภาษีไม่รองรับ — ไม่คำนวณด้วยกฎปีอื่น', incomplete: 'ข้อมูลไม่ครบ — ผลบางส่วนยังต้องตรวจสอบ', estimate: 'ประมาณการจากสูตรต้นแบบ — ยังไม่ยืนยัน' };

export default function TaxReports({ result }: { result: CalculationResult }) {
  const { data, update, hydrated } = useTaxData();
  if (!hydrated) return <div className="panel" role="status">กำลังเตรียมรายงานจากข้อมูลในเครื่องนี้…</div>;
  const report = buildTaxReport(data, result);
  const count = report.documents.filter(x => data.documentChecks.includes(x.id)).length;
  const line = (label: string, value: string) => <div className="summary-line" key={label}><span>{label}</span><strong>{value}</strong></div>;
  return <section className="tax-report" aria-label="รายงานจากข้อมูลปัจจุบัน">
    <div className="notice warning" role="note"><CircleHelp size={20}/><div><strong>ตัวอย่างเพื่อทดลองระบบ — ยังไม่ยืนยันความถูกต้องทางภาษี</strong><p>สรุปนี้ไม่ใช่แบบยื่นภาษีอย่างเป็นทางการ ต้องตรวจสอบข้อมูล กฎ และสิทธิก่อนยื่นจริง ไม่รับอัปโหลดหรือจัดเก็บเอกสารภาษี</p></div></div>
    <div className="two-column">
      <div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>รายการเอกสารที่ควรตรวจสอบ</h3><p>ตามประเภทเงินได้และคำตอบปัจจุบัน เป็นรายการแนะนำในต้นแบบ ยังไม่ใช่รายการทางการที่ครบถ้วน การติ๊กไม่ได้ยืนยันสิทธิ</p></div></div>
        {report.documents.length === 0 ? <div className="empty-state"><p>ยังไม่มีรายการเอกสาร เลือกประเภทเงินได้และค่าลดหย่อนด้วยข้อมูลสมมติก่อน</p><Button asChild variant="outline" className="secondary-button"><a href="/income">ไปหน้ารายได้ <ArrowRight size={16}/></a></Button></div> : report.documents.map(x => <label className="document-row" key={x.id}><input type="checkbox" checked={data.documentChecks.includes(x.id)} onChange={e => { const checked = e.target.checked; update(d => ({ documentChecks: checked ? [...new Set([...d.documentChecks, x.id])] : d.documentChecks.filter(id => id !== x.id) }), false); }}/><FileCheck2 size={20}/><span>{x.label}<small className="field-hint">{x.reason}{x.pending ? ' · รอตรวจสอบ' : ''}</small></span></label>)}
        <p className="small-note">เตรียมแล้ว {count} จาก {report.documents.length} รายการ · เมื่อข้อมูลที่เกี่ยวข้องเปลี่ยน ต้องตรวจรายการนั้นใหม่</p>
        <Button variant="outline" className="secondary-button" disabled={!report.canShowAmounts} onClick={() => window.print()}><Download size={16}/> พิมพ์ / บันทึกเป็น PDF</Button>
        <p className="small-note">บันทึกเป็น PDF ได้จากหน้าต่างพิมพ์ของเบราว์เซอร์ · ดาวน์โหลดไฟล์โดยตรง: ยังไม่รองรับ</p>
      </div>
      <div className="panel soft-panel" aria-label="สรุปภาษีปัจจุบัน"><span className="icon-tile blue"><ClipboardList size={22}/></span><h3>สรุปภาษีจากข้อมูลปัจจุบัน</h3>
        {line('ปีภาษีที่เลือก', data.taxYear || 'ยังไม่ได้เลือก')}
        <p className="small-note">{report.sourceLabel} · ใช้เฉพาะตัวเลขสมมติ ไม่ใช่ข้อมูลจริง</p>
        <p role="status"><strong>{statusLabels[report.status]}</strong></p>
        {report.categories.length > 0 && <div className="q-block"><strong>ประเภทเงินได้ที่เลือก / มีข้อมูล</strong><ul className="evidence-list">{report.categories.map((c, i) => <li key={`${c}-${i}`}>{c}</li>)}</ul></div>}
        {report.canShowAmounts ? <>
          {line('รายได้รวมที่นำมาคำนวณ (บาท/ปี)', money(result.annualIncome))}
          {line('ค่าใช้จ่ายที่สูตรหักให้ (ประมาณ)', money(result.salaryExpense))}
          {line('ค่าลดหย่อนที่สูตรนับ (รวมส่วนตัว)', money(result.deductionTotal))}
          {line('ค่าลดหย่อนรอยืนยัน (ยังไม่นับ)', money(result.pendingDeductionPotential))}
          {data.selectedDeductions.filter(n => n !== 'ค่าลดหย่อนส่วนตัว').map(n => <p className="small-note" key={n}>{n}: {result.deductionStatus[n] === 'counted' ? 'สูตรต้นแบบนับแล้ว ไม่ใช่การอนุมัติสิทธิ' : result.deductionStatus[n] === 'ineligible' ? 'ไม่นับ ตามคำตอบที่กรอก' : 'รอยืนยัน ยังไม่นับ'}</p>)}
          {line('เงินได้สุทธิ (ประมาณ)', money(result.taxableIncome))}
          {line('ภาษีประมาณการก่อนหัก ณ ที่จ่าย', money(result.estimatedTax))}
          {line('ภาษีหัก ณ ที่จ่ายที่นำมาคำนวณ', money(result.withheldTax))}
          {line(result.balance < 0 ? 'ยอดที่อาจได้คืน (ประมาณ)' : 'ยอดชำระเพิ่ม (ประมาณ)', money(Math.abs(result.balance)))}
          <p className="small-note">วิธีคำนวณ: {result.method === 'alt-0.5%' ? 'วิธี 0.5%' : 'ขั้นบันได'} · เครดิตภาษีอื่นยังไม่รองรับ</p>
        </> : <div className="empty-state"><p>{report.status === 'invalid' ? 'แก้ช่องที่มีข้อความผิดพลาดในหน้ารายได้หรือค่าลดหย่อนก่อน' : report.status === 'year-blocked' ? 'เลือกปีภาษีที่รองรับก่อน' : 'กรอกยอดรายได้สมมติให้ครบก่อนแสดงผล'}</p></div>}
        {report.issues.length > 0 && <ul className="evidence-list">{report.issues.map(x => <li key={x}>{x}</li>)}</ul>}
        {!result.yearBlocked && <div className="q-block"><strong>สถานะกฎปี {data.taxYear}: {report.rules.allVerified ? STATUS_LABEL.verified : STATUS_LABEL.pending}</strong><p className="small-note">สถานะตามทะเบียนกฎ ไม่ใช่การรับรองรายงานหรือสิทธิทั้งหมด · คำถามและเงื่อนไขบางรายการยังรอตรวจสอบ</p><a href={report.rules.sourceUrl} target="_blank" rel="noreferrer">คู่มือกรมสรรพากรที่ทะเบียนกฎอ้างอิง (ปี 2568)</a><p className="small-note">ตรวจทานในทะเบียนล่าสุด {report.rules.lastReviewed} · วันมีผล: ไม่ระบุ{!report.rules.allVerified ? ' · ปีที่เลือกยังใช้ค่าอ้างอิงปี 2568 เพื่อทดลองเท่านั้น' : ''}</p></div>}
        {report.canShowAmounts && result.notes.length > 0 && <div className="q-block"><strong>ข้อจำกัดของผลคำนวณ</strong><ul className="evidence-list">{result.notes.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        <div className="form-actions"><Button asChild variant="outline" className="secondary-button"><a href="/income">แก้ไขรายได้</a></Button><Button asChild className="primary-button"><a href={report.canShowAmounts ? '/calculator' : '/deductions'}>{report.canShowAmounts ? 'ดูการคำนวณทีละขั้น' : 'ตรวจค่าลดหย่อน'} <ArrowRight size={16}/></a></Button></div>
      </div>
    </div>
  </section>;
}