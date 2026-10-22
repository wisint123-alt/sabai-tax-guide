// @ts-nocheck
import "./tax-app.css";
import React, { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useTaxData, WELCOME } from '@/lib/tax-data';
import { computeSummary, validateAmount } from '@/lib/tax';

import {
  Bot, Home, Wallet, Gift, Calculator, MessageCircle, FileText, Settings,
  ChartNoAxesCombined, ShieldCheck, Users, BriefcaseBusiness, Store,
  Laptop, ChevronRight, ChevronLeft, ArrowRight, ArrowUpRight, Send,
  CheckCircle2, CircleHelp, Download, Sparkles, Menu, X, HeartPulse,
  BookOpenCheck, ClipboardList, Landmark, FileCheck2, Lightbulb, LockKeyhole
} from 'lucide-react';

const navItems = [
  { id: 'home', label: 'หน้าแรก', icon: Home },
  { id: 'income', label: 'กรอกข้อมูลรายได้', icon: Wallet },
  { id: 'deductions', label: 'ค่าลดหย่อนภาษี', icon: Gift },
  { id: 'calculator', label: 'คำนวณภาษี', icon: Calculator },
  { id: 'expenses', label: 'จัดการรายได้-ค่าใช้จ่าย', icon: BriefcaseBusiness },
  { id: 'chat', label: 'AI Tax Chat', icon: MessageCircle },
  { id: 'reports', label: 'รายงานและเอกสาร', icon: ChartNoAxesCombined },
];

const userTypes = [
  { id: 'salary', title: 'พนักงานประจำ', detail: 'เงินเดือนและโบนัส', icon: BriefcaseBusiness, tint: 'blue' },
  { id: 'freelance', title: 'ฟรีแลนซ์', detail: 'รับจ้างและบริการ', icon: Laptop, tint: 'purple' },
  { id: 'seller', title: 'แม่ค้าออนไลน์', detail: 'ขายสินค้าออนไลน์', icon: Store, tint: 'orange' },
  { id: 'professional', title: 'วิชาชีพอิสระ', detail: 'ตรวจประเภทเงินได้ก่อน', icon: Users, tint: 'green' },
];

const deductionGroups = [
  { title: 'ส่วนตัวและครอบครัว', total: 60000, tint: 'blue', icon: Users, items: [
    { name: 'ค่าลดหย่อนส่วนตัว', amount: 60000, checked: true },
    { name: 'คู่สมรสไม่มีเงินได้', amount: 0, checked: false },
    { name: 'บุตร', amount: 0, checked: false },
    { name: 'บิดามารดา', amount: 0, checked: false },
  ]},
  { title: 'ประกันและสุขภาพ', total: 0, tint: 'green', icon: HeartPulse, items: [
    { name: 'ประกันชีวิต', amount: 0, checked: false },
    { name: 'ประกันสุขภาพ', amount: 0, checked: false },
    { name: 'ประกันสังคม', amount: 0, checked: false },
  ]},
  { title: 'การลงทุน', total: 0, tint: 'purple', icon: ChartNoAxesCombined, items: [
    { name: 'กองทุน SSF / RMF', amount: 0, checked: false },
    { name: 'กองทุนสำรองเลี้ยงชีพ', amount: 0, checked: false },
  ]},
  { title: 'บ้านและการศึกษา', total: 0, tint: 'orange', icon: Home, items: [
    { name: 'ดอกเบี้ยเงินกู้บ้าน', amount: 0, checked: false },
    { name: 'ค่าใช้จ่ายเพื่อการศึกษา', amount: 0, checked: false },
  ]},
  { title: 'บริจาค', total: 0, tint: 'pink', icon: Gift, items: [
    { name: 'เงินบริจาค', amount: 0, checked: false },
  ]},
];

function money(n) {
  return new Intl.NumberFormat('th-TH', { maximumFractionDigits: 0 }).format(n || 0);
}
function Robot({ small = false }) {
  return <span className={`robot ${small ? 'robot-small' : ''}`}><Bot size={small ? 20 : 27} /></span>;
}
const PATHS = { home: '/', income: '/income', deductions: '/deductions', calculator: '/calculator', expenses: '/expenses', chat: '/chat', reports: '/reports', settings: '/settings' };
const DOCS = ['หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) หากมี','เอกสารรายได้และหลักฐานการรับเงิน','หลักฐานค่าลดหย่อนที่เกี่ยวข้องและเข้าเงื่อนไข','เอกสารประกันหรือกองทุน หากใช้สิทธิ','หลักฐานค่าใช้จ่ายที่เกี่ยวข้องกับเงินได้'];

function AmountField({ label, value, onChange, placeholder, hint }) {
  const err = validateAmount(value);
  return <label>{label}<input type="number" inputMode="numeric" min="0" value={value} aria-invalid={!!err} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>{err ? <small className="field-error" role="alert">{err}</small> : hint ? <small className="field-hint">{hint}</small> : null}</label>;
}

export default function TaxApp({ page = 'home' }: { page?: string }) {
  const navigate = useNavigate();
  const [mobileNav, setMobileNav] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [chatError, setChatError] = useState('');
  const { data, update, loadSample, clearAll } = useTaxData();
  const { taxYear, userType, monthlySalary, bonus, otherIncome, selectedDeductions, deductionAmounts, messages, showDemo, documentChecks, source } = data;
  const chatInput = data.chatDraft;
  const setChatInput = v => update({ chatDraft: v }, false);
  const setTaxYear = v => update({ taxYear: v });
  const setUserType = v => update({ userType: v });
  const setMonthlySalary = v => update({ monthlySalary: v });
  const setBonus = v => update({ bonus: v });
  const setOtherIncome = v => update({ otherIncome: v });
  const setShowDemo = v => update({ showDemo: v }, false);
  const { annualIncome, salaryExpense, deductionTotal, taxableIncome, estimatedTax, hasErrors } = computeSummary(data);
  const userTypeTitle = userTypes.find(u => u.id === userType)?.title || '';
  const sourceLabel = source === 'sample' ? 'ข้อมูลตัวอย่าง' : source === 'empty' ? 'ยังไม่มีข้อมูล' : 'ข้อมูลของคุณ (ในเครื่องนี้)';

  const go = (id) => { setMobileNav(false); navigate({ to: PATHS[id] || '/' }); window.scrollTo({ top: 0 }); };
  const sendChat = (text = chatInput) => {
    const q = text.trim();
    if (!q || thinking) return;
    if (q.length > 500) { setChatError('คำถามยาวเกินไป (ไม่เกิน 500 ตัวอักษร)'); return; }
    if (/\d{13}/.test(q.replace(/[\s-]/g, ''))) { setChatError('ดูเหมือนมีเลข 13 หลัก กรุณาอย่าใส่เลขบัตรประชาชนหรือข้อมูลส่วนตัว'); return; }
    setChatError('');
    update(d => ({ messages: [...d.messages, { role: 'user', text: q }], chatDraft: '' }), false);
    const lower = q.toLowerCase();
    let answer = 'เพื่อให้ตอบได้ถูกต้อง ขอทราบปีภาษี ประเภทเงินได้ และรายละเอียดที่เกี่ยวข้องเพิ่มเติมค่ะ คำตอบในต้นแบบนี้เป็นข้อมูลตัวอย่าง โปรดตรวจสอบกับกรมสรรพากรก่อนนำไปใช้จริง';
    if (lower.includes('เงินเดือน') || lower.includes('ภาษี')) answer = 'โดยทั่วไป การประเมินภาษีต้องพิจารณารายได้ตลอดปี ค่าใช้จ่าย ค่าลดหย่อน และภาษีหัก ณ ที่จ่ายค่ะ หากคุณกรอกข้อมูลในหน้า “กรอกข้อมูลรายได้” ระบบต้นแบบจะแสดงตัวอย่างการสรุปข้อมูลให้ดูได้ ทั้งนี้คำตอบนี้ยังไม่ได้เชื่อมต่อฐานความรู้ภาษีที่ตรวจสอบแล้ว';
    if (lower.includes('พ่อ') || lower.includes('แม่') || lower.includes('บิดา') || lower.includes('มารดา')) answer = 'การใช้สิทธิลดหย่อนบิดามารดามีเงื่อนไข เช่น อายุ รายได้ของบิดามารดา และการใช้สิทธิของบุตรคนอื่นในปีภาษีนั้น ควรตรวจสอบข้อกำหนดของปีภาษีที่เกี่ยวข้องและเอกสารทางการก่อนสรุปสิทธิค่ะ';
    if (lower.includes('ออนไลน์') || lower.includes('ขายของ')) answer = 'รายได้จากการขายของออนไลน์ต้องพิจารณาลักษณะกิจกรรม รายรับ ต้นทุน และค่าใช้จ่ายจริง เพื่อจำแนกประเภทเงินได้ให้เหมาะสม อย่าเลือกประเภทเงินได้จากชื่อแพลตฟอร์มเพียงอย่างเดียวค่ะ';
    answer += ' (คำตอบสำเร็จรูปในโหมดตัวอย่าง)';
    setThinking(true);
    setTimeout(() => { update(d => ({ messages: [...d.messages, { role: 'assistant', text: answer }] }), false); setThinking(false); }, 600);
  };

  const Sidebar = () => <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
    <div className="brand"><Robot /><div><strong>AI Tax Assistant</strong><small>ผู้ช่วยภาษีอัจฉริยะ</small></div><button className="icon-button mobile-close" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
    <div className="nav-caption">เมนูหลัก</div>
    <nav>{navItems.map(item => {
      const Icon = item.icon;
      return <Link key={item.id} to={PATHS[item.id]} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => setMobileNav(false)}><Icon size={18}/><span>{item.label}</span>{page === item.id && <ChevronRight size={16} className="nav-chevron"/>}</Link>;
    })}</nav>
    <div className="sidebar-bottom">
      <div className="security-note"><ShieldCheck size={20}/><div><strong>ออกแบบโดยคำนึงถึงความปลอดภัย</strong><small>ต้นแบบนี้ใช้ข้อมูลจำลองเท่านั้น</small></div></div>
      <button className="nav-item" onClick={() => go('settings')}><Settings size={18}/><span>ตั้งค่า</span></button>
    </div>
  </aside>;

  const Header = ({ eyebrow, title, subtitle, icon: Icon = Sparkles }) => <div className="page-heading">
    <div className="heading-icon"><Icon size={25}/></div>
    <div><div className="eyebrow">{eyebrow || 'AI TAX ASSISTANT'}</div><h1>{title}</h1><p>{subtitle}</p></div>
  </div>;

  const DemoBanner = () => showDemo && <div className="demo-banner"><CircleHelp size={18}/><span><strong>โหมดต้นแบบ:</strong> ข้อมูลและผลลัพธ์เป็นตัวอย่าง ยังไม่ใช่คำแนะนำหรือผลคำนวณสำหรับยื่นภาษีจริง</span><button aria-label="ปิดข้อความ" onClick={() => setShowDemo(false)}><X size={16}/></button></div>;

  const HomePage = () => <><div className="hero-card">
    <div className="hero-copy"><span className="pill"><Sparkles size={14}/> TAX MADE SIMPLE</span><h2>เรื่องภาษี<br/><em>ให้เราเป็นผู้ช่วยคุณ</em></h2><p>เข้าใจรายได้ ตรวจสอบค่าลดหย่อน และเรียนรู้เรื่องภาษีได้ง่ายขึ้นในที่เดียว</p><button className="primary-button" onClick={() => go('income')}>เริ่มต้นใช้งาน <ArrowRight size={17}/></button><div className="hero-trust"><span><ShieldCheck size={15}/> แหล่งอ้างอิงทางการ (เร็ว ๆ นี้)</span><span><BookOpenCheck size={15}/> อธิบายทีละขั้น</span></div></div>
    <div className="hero-art"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="hero-robot"><Robot/></div><div className="floating-card float-top"><ShieldCheck size={18}/><span>ตรวจสอบสิทธิ</span></div><div className="floating-card float-bottom"><Calculator size={18}/><span>สรุปภาษีง่าย ๆ</span></div><div className="sparkle s1">✦</div><div className="sparkle s2">✧</div></div>
  </div>
  <div className="section-title"><div><h2>เลือกประเภทผู้ใช้งาน</h2><p>เริ่มจากลักษณะรายได้ของคุณ</p></div><span className="subtle-link">เลือกได้ภายหลัง</span></div>
  <div className="user-grid">{userTypes.map(item => { const Icon = item.icon; return <button className={`user-card ${userType === item.id ? 'chosen' : ''}`} key={item.id} onClick={() => {setUserType(item.id); go('income')}}><span className={`icon-tile ${item.tint}`}><Icon size={23}/></span><strong>{item.title}</strong><small>{item.detail}</small><span className="card-arrow"><ArrowUpRight size={16}/></span></button>})}</div>
  <div className="section-title"><div><h2>ผู้ช่วยของคุณทำอะไรได้บ้าง?</h2><p>เลือกฟังก์ชันเพื่อเริ่มต้นใช้งาน</p></div></div>
  <div className="feature-grid">
    {[{id:'deductions',icon:Gift,title:'ตรวจสอบค่าลดหย่อน',desc:'ตอบคำถามเพื่อเช็กสิทธิที่อาจเข้าเงื่อนไข'},{id:'calculator',icon:Calculator,title:'คำนวณภาษี',desc:'ดูตัวอย่างการคำนวณทีละขั้น'},{id:'chat',icon:MessageCircle,title:'ถาม AI เรื่องภาษี',desc:'ถามคำถามและดูคำตอบตัวอย่าง'},{id:'reports',icon:FileText,title:'เอกสารและรายงาน',desc:'ดูรายการเอกสารที่ควรเตรียม'}].map(f => {const Icon=f.icon;return <button className="feature-card" key={f.id} onClick={()=>go(f.id)}><span className="feature-icon"><Icon size={21}/></span><span><strong>{f.title}</strong><small>{f.desc}</small></span><ChevronRight size={17}/></button>})}
  </div>
  <div className="bottom-tip"><Lightbulb size={22}/><div><strong>เริ่มต้นง่าย ๆ ไม่ต้องรู้เรื่องภาษีมาก่อน</strong><p>ตอบคำถามตามจริง ระบบจะช่วยจัดระเบียบข้อมูลและอธิบายขั้นตอนให้เข้าใจง่ายขึ้น</p></div></div>
  </>;

  const IncomePage = () => <><Header title="กรอกข้อมูลรายได้" subtitle="เริ่มจากข้อมูลพื้นฐาน เพื่อเตรียมสรุปรายได้ในต้นแบบ" icon={Wallet}/><DemoBanner/>
    <div className="two-column"><div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>ข้อมูลรายได้ของคุณ</h3><p>กรอกตัวเลขสมมติหรือข้อมูลทดสอบเท่านั้น</p></div></div>
      <label>ปีภาษี<select value={taxYear} onChange={e=>setTaxYear(e.target.value)}><option value="2568">2568</option><option value="2569">2569 (ต้องตรวจสอบกฎที่ใช้)</option></select></label>
      <label>ประเภทผู้ใช้งาน<select value={userType} onChange={e=>setUserType(e.target.value)}>{userTypes.map(u=><option value={u.id} key={u.id}>{u.title}</option>)}</select></label>
      {AmountField({ label: 'รายได้ต่อเดือน (บาท)', value: monthlySalary, onChange: setMonthlySalary, placeholder: 'เช่น 35000', hint: 'เงินเดือนก่อนหักภาษีและประกันสังคม' })}
      {AmountField({ label: 'โบนัสรวมทั้งปี (บาท)', value: bonus, onChange: setBonus, placeholder: '0', hint: 'ไม่มีให้เว้นว่างหรือใส่ 0' })}
      {AmountField({ label: 'รายได้อื่นทั้งปี (บาท)', value: otherIncome, onChange: setOtherIncome, placeholder: '0', hint: 'ใช้ตัวเลขสมมติเท่านั้น' })}
      <div className="form-actions"><button className="secondary-button" onClick={()=>go('home')}><ChevronLeft size={16}/> ย้อนกลับ</button><button className="primary-button" onClick={()=>go('deductions')}>ต่อไป: ค่าลดหย่อน <ArrowRight size={16}/></button></div>
    </div><div className="panel soft-panel"><div className="mini-robot"><Robot/></div><h3>ทำไมต้องกรอกข้อมูลนี้?</h3><p>รายได้ทั้งปีเป็นจุดเริ่มต้นของการประเมินภาษี ระบบจริงควรพิจารณาประเภทเงินได้ ค่าใช้จ่าย ค่าลดหย่อน และภาษีหัก ณ ที่จ่ายตามกฎของปีภาษี</p><div className="summary-mini"><span>รายได้ต่อปีจากข้อมูลที่กรอก</span><strong>฿ {money(annualIncome)}</strong><small>เป็นยอดเบื้องต้น ยังไม่ใช่เงินได้สุทธิเพื่อเสียภาษี</small></div></div></div>
  </>;

  const DeductionsPage = () => <><Header title="ตรวจสอบค่าลดหย่อนภาษี" subtitle="เลือกหัวข้อที่ต้องการตรวจสอบ แล้วใส่ยอดตัวอย่างเพื่อดูการสรุป" icon={Gift}/><DemoBanner/>
    <div className="notice"><ShieldCheck size={20}/><div><strong>ตรวจสอบเงื่อนไขก่อนใช้สิทธิ</strong><p>รายการและวงเงินในต้นแบบนี้เป็นตัวอย่าง ต้องตรวจสอบกฎหมายและหลักฐานตามปีภาษีก่อนใช้งานจริง</p></div></div>
    {selectedDeductions.length===0 && <div className="notice"><CircleHelp size={20}/><div><strong>ยังไม่ได้เลือกค่าลดหย่อน</strong><p>ติ๊กหัวข้อที่เกี่ยวข้องกับคุณ แล้วใส่ยอดเงิน ช่องจำนวนเงินจะใช้ได้เมื่อติ๊กเลือกแล้ว</p></div></div>}
    <div className="deduction-grid">{deductionGroups.map(group=>{const Icon=group.icon;return <div className="deduction-card" key={group.title}><div className="deduction-head"><span className={`icon-tile ${group.tint}`}><Icon size={20}/></span><div><h3>{group.title}</h3><small>เลือกเพื่อลองจัดรายการ · ยังไม่ตรวจเพดานวงเงิน</small></div></div>{group.items.map(item=>{const on=selectedDeductions.includes(item.name);const val=deductionAmounts[item.name] ?? '';const err=on?validateAmount(val):null;return <div key={item.name}><div className="deduction-row"><label className="check-label"><input type="checkbox" checked={on} onChange={e=>{const c=e.target.checked;update(d=>({selectedDeductions:c?[...d.selectedDeductions,item.name]:d.selectedDeductions.filter(n=>n!==item.name)}));}}/><span>{item.name}</span></label><input className="amount-input" aria-label={`จำนวนเงิน ${item.name} (บาท)`} aria-invalid={!!err} disabled={!on} type="number" inputMode="numeric" min="0" placeholder="0" value={val} onChange={e=>{const v=e.target.value;update(d=>({deductionAmounts:{...d.deductionAmounts,[item.name]:v}}));}}/></div>{err && <small className="field-error" role="alert">{err}</small>}</div>})}<button className="text-button" onClick={()=>{update({chatDraft:`ช่วยอธิบายเงื่อนไขค่าลดหย่อนหมวด "${group.title}"`},false); go('chat');}}>ถาม AI เกี่ยวกับสิทธินี้ <ChevronRight size={15}/></button></div>})}</div>
    <div className="sticky-summary"><div><small>ยอดที่เลือกไว้ในต้นแบบ</small><strong>฿ {money(deductionTotal)}</strong></div><button className="primary-button" onClick={()=>go('calculator')}>ดูตัวอย่างคำนวณ <ArrowRight size={16}/></button></div>
  </>;

  const CalcBlocked = () => <><Header title="คำนวณภาษี" subtitle="ดูตัวอย่างวิธีสรุปรายได้ ค่าใช้จ่าย และค่าลดหย่อน" icon={Calculator}/><DemoBanner/><div className="panel empty-state"><span className="icon-tile blue"><Calculator size={22}/></span>{hasErrors ? <><h3>มีข้อมูลที่กรอกไม่ถูกต้อง</h3><p>กรุณาแก้ไขช่องที่มีข้อความสีแดงในหน้ารายได้หรือค่าลดหย่อนก่อน แล้วระบบจะแสดงตัวอย่างการคำนวณ</p><div className="form-actions" style={{justifyContent:'center'}}><button className="secondary-button" onClick={()=>go('income')}>ตรวจหน้ารายได้</button><button className="primary-button" onClick={()=>go('deductions')}>ตรวจหน้าค่าลดหย่อน</button></div></> : <><h3>ยังไม่มีข้อมูลรายได้</h3><p>กรอกรายได้ก่อน เพื่อดูตัวอย่างการคำนวณทีละขั้น</p><button className="primary-button" onClick={()=>go('income')}>ไปกรอกข้อมูลรายได้ <ArrowRight size={16}/></button></>}</div></>;

  const CalculatorPage = () => (hasErrors || annualIncome <= 0) ? CalcBlocked() : <><Header title="คำนวณภาษี" subtitle="ดูตัวอย่างวิธีสรุปรายได้ ค่าใช้จ่าย และค่าลดหย่อน" icon={Calculator}/><DemoBanner/>{userType!=='salary' && <div className="notice warning"><CircleHelp size={20}/><div><strong>สูตรนี้อิงรายได้แบบเงินเดือนเท่านั้น</strong><p>สำหรับ{userTypeTitle} อัตราค่าใช้จ่ายอาจต่างออกไป ต้องตรวจสอบประเภทเงินได้กับกรมสรรพากรก่อน</p></div></div>}
    <div className="result-banner"><div><span className="pill pill-white">ผลลัพธ์จากข้อมูลที่กรอก</span><h2>฿ {money(estimatedTax)}</h2><p>ภาษีประมาณการในสูตรสาธิตเท่านั้น</p></div><div className="result-graphic"><Calculator size={50}/></div></div>
    <div className="metric-grid"><div className="metric-card"><span>รายได้รวมทั้งปี</span><strong>฿ {money(annualIncome)}</strong></div><div className="metric-card"><span>ค่าใช้จ่ายตัวอย่าง</span><strong>฿ {money(salaryExpense)}</strong></div><div className="metric-card"><span>ค่าลดหย่อนที่เลือก</span><strong>฿ {money(deductionTotal)}</strong></div><div className="metric-card highlight"><span>เงินได้หลังหักรายการข้างต้น</span><strong>฿ {money(taxableIncome)}</strong></div></div>
    <div className="panel"><div className="panel-title"><span className="step-number">✓</span><div><h3>สรุปวิธีคำนวณในต้นแบบ</h3><p>ยอดด้านล่างแสดงวิธีแยกรายการ ไม่ใช่การยืนยันสิทธิหรือผลภาษีจริง</p></div></div><div className="calculation-row"><span>รายได้รวมทั้งปี</span><strong>฿ {money(annualIncome)}</strong></div><div className="calculation-row"><span>หักค่าใช้จ่ายตัวอย่าง</span><strong>− ฿ {money(salaryExpense)}</strong></div><div className="calculation-row"><span>หักค่าลดหย่อนที่เลือก</span><strong>− ฿ {money(deductionTotal)}</strong></div><div className="calculation-row total"><span>ยอดหลังหักรายการข้างต้น</span><strong>฿ {money(taxableIncome)}</strong></div><div className="notice warning"><CircleHelp size={20}/><div><strong>ข้อจำกัดสำคัญ</strong><p>สูตรนี้ยังไม่ครอบคลุมประเภทเงินได้ทั้งหมด เงื่อนไขเพดานค่าลดหย่อน เครดิตภาษี ภาษีหัก ณ ที่จ่าย และข้อกำหนดเฉพาะปี จึงห้ามใช้ยอดนี้ยื่นภาษีจริง</p></div></div><div className="form-actions"><button className="secondary-button" onClick={()=>go('income')}><ChevronLeft size={16}/> แก้ไขรายได้</button><button className="primary-button" onClick={()=>go('reports')}>ดูรายการเอกสาร <ArrowRight size={16}/></button></div></div>
  </>;

  const ChatPage = () => <><Header title="AI Tax Consultant" subtitle="ถามเรื่องภาษีด้วยภาษาที่เข้าใจง่าย" icon={MessageCircle}/><DemoBanner/>
    <div className="chat-layout"><div className="chat-panel"><div className="chat-top"><Robot/><div><strong>AI Tax Assistant</strong><small><span className="status-dot"></span> โหมดตัวอย่าง — คำตอบสำเร็จรูป ยังไม่เชื่อม AI จริง</small></div>{messages.length>1 && <button className="text-button" onClick={()=>update({messages:[WELCOME]},false)}>เริ่มแชทใหม่</button>}</div><div className="chat-messages">{messages.map((m,i)=><div key={i} className={`message ${m.role}`}><div className="message-avatar">{m.role==='assistant'?<Bot size={17}/>:<Users size={17}/>}</div><div className="message-bubble">{m.text}</div></div>)}{thinking && <div className="message assistant"><div className="message-avatar"><Bot size={17}/></div><div className="message-bubble typing">กำลังพิมพ์คำตอบ…</div></div>}</div><div className="suggested-questions"><span>ลองถามคำถามเหล่านี้</span>{['เงินเดือนต้องเสียภาษีไหม?','พ่อแม่ลดหย่อนภาษีได้หรือไม่?','ขายของออนไลน์ต้องเตรียมอะไรบ้าง?'].map(q=><button key={q} disabled={thinking} onClick={()=>sendChat(q)}>{q}<ArrowUpRight size={14}/></button>)}</div>{chatError && <small className="field-error" role="alert" style={{padding:'0 16px'}}>{chatError}</small>}<form className="chat-input" onSubmit={e=>{e.preventDefault();sendChat()}}><input value={chatInput} maxLength={500} onChange={e=>{setChatInput(e.target.value); if(chatError) setChatError('');}} placeholder="พิมพ์คำถามเกี่ยวกับภาษี (ห้ามใส่เลขบัตรประชาชน)..." aria-label="พิมพ์คำถาม"/><button className="send-button" type="submit" disabled={thinking||!chatInput.trim()} aria-label="ส่งคำถาม"><Send size={18}/></button></form></div><aside className="chat-aside"><div className="panel"><span className="icon-tile blue"><BookOpenCheck size={20}/></span><h3>คำตอบที่ดีควรมีอะไร?</h3><ul className="check-list"><li><CheckCircle2/> อธิบายด้วยภาษาง่าย</li><li><CheckCircle2/> ถามข้อมูลเพิ่มเมื่อจำเป็น</li><li><CheckCircle2/> แสดงแหล่งอ้างอิงทางการ</li><li><CheckCircle2/> ระบุข้อจำกัดให้ชัดเจน</li></ul></div><div className="panel"><span className="icon-tile green"><LockKeyhole size={20}/></span><h3>อย่าใส่ข้อมูลส่วนตัวจริง</h3><p>ในต้นแบบนี้ไม่ควรพิมพ์เลขบัตรประชาชน ข้อมูลบัญชีธนาคาร หรือเอกสารภาษีจริง</p></div></aside></div>
  </>;

  const ExpensesPage = () => <><Header title="จัดการรายได้และค่าใช้จ่าย" subtitle="ตัวอย่างการจัดหมวดหมู่รายได้และค่าใช้จ่าย" icon={BriefcaseBusiness}/><DemoBanner/><div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>รายการตัวอย่าง</h3><p>ข้อมูลสาธิตเพื่อทดลองหน้าจอเท่านั้น</p></div></div>{[{name:'เงินเดือน',type:'รายได้',amount:monthlySalary?Number(monthlySalary)*12:0},{name:'โบนัส',type:'รายได้',amount:Number(bonus||0)},{name:'รายได้อื่น',type:'รายได้',amount:Number(otherIncome||0)}].map((x,i)=><div className="expense-row" key={x.name}><span className="expense-symbol"><Wallet size={18}/></span><div className="expense-main"><strong>{x.name}</strong><small>{x.type} · ข้อมูลจำลอง</small></div><strong>฿ {money(x.amount)}</strong></div>)}<div className="calculation-row total"><span>รวมรายได้ที่บันทึก</span><strong>฿ {money(annualIncome)}</strong></div><button className="primary-button" onClick={()=>go('income')}>แก้ไขข้อมูลรายได้ <ArrowRight size={16}/></button></div></>;

  const ReportsPage = () => <><Header title="รายงานและเอกสาร" subtitle="ดูรายการข้อมูลและเอกสารที่ควรตรวจสอบก่อนยื่นแบบ" icon={FileText}/><DemoBanner/><div className="two-column"><div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>รายการเอกสารที่ควรตรวจสอบ</h3><p>รายการทั่วไป ตัวอย่างนี้ไม่ใช่รายการบังคับสำหรับทุกคน · ไม่ต้องอัปโหลดเอกสาร แค่ติ๊กเพื่อจดว่าเตรียมแล้ว</p></div></div>{DOCS.map(x=><label className="document-row" key={x}><input type="checkbox" checked={documentChecks.includes(x)} onChange={e=>update(d=>({documentChecks:e.target.checked?[...d.documentChecks,x]:d.documentChecks.filter(n=>n!==x)}))}/><FileCheck2 size={20}/><span>{x}</span></label>)}<p className="small-note">เตรียมแล้ว {documentChecks.length} จาก {DOCS.length} รายการ</p><button className="secondary-button" onClick={()=>window.print()}><Download size={16}/> พิมพ์ / บันทึกเป็น PDF</button></div><div className="panel soft-panel"><span className="icon-tile blue"><ClipboardList size={22}/></span><h3>สรุปข้อมูล{source==='sample'?'ตัวอย่าง':'ของคุณ'}</h3>{annualIncome<=0||hasErrors ? <div className="empty-state"><p>{hasErrors?'มีช่องที่กรอกไม่ถูกต้อง จึงยังสรุปผลไม่ได้':'ยังไม่มีข้อมูลรายได้ให้สรุป'}</p><button className="primary-button" onClick={()=>go('income')}>ไปกรอกข้อมูลรายได้ <ArrowRight size={16}/></button></div> : <><div className="summary-line"><span>ปีภาษี</span><strong>{taxYear}</strong></div><div className="summary-line"><span>ประเภทผู้ใช้งาน</span><strong>{userTypeTitle}</strong></div><div className="summary-line"><span>รายได้รวม</span><strong>฿ {money(annualIncome)}</strong></div><div className="summary-line"><span>ค่าลดหย่อนที่เลือก</span><strong>฿ {money(deductionTotal)}</strong></div><div className="summary-line"><span>ผลภาษีในสูตรสาธิต</span><strong className="text-blue">฿ {money(estimatedTax)}</strong></div><p className="small-note">ผลลัพธ์ทั้งหมดเป็นการประมาณด้วยสูตรสาธิตที่ยังไม่ได้ตรวจสอบกับกรมสรรพากร ห้ามใช้ยื่นภาษีจริง</p><button className="primary-button full-width" onClick={()=>go('calculator')}>กลับไปดูการคำนวณ <ArrowRight size={16}/></button></>}</div></div></>;

  const SettingsPage = () => <><Header title="ตั้งค่า" subtitle="ตัวเลือกทั่วไปสำหรับต้นแบบ" icon={Settings}/><div className="panel settings-panel"><div className="setting-row"><div><strong>แสดงคำเตือนโหมดต้นแบบ</strong><small>เตือนว่าข้อมูลและผลคำนวณเป็นตัวอย่าง</small></div><input type="checkbox" aria-label="แสดงคำเตือนโหมดต้นแบบ" checked={showDemo} onChange={e=>setShowDemo(e.target.checked)}/></div><div className="setting-row"><div><strong>ปีภาษีที่เลือก</strong><small>ใช้แสดงในหน้าสรุป ยังไม่เปลี่ยนสูตรคำนวณ</small></div><select aria-label="ปีภาษี" value={taxYear} onChange={e=>setTaxYear(e.target.value)}><option value="2568">2568</option><option value="2569">2569 (ต้องตรวจสอบกฎที่ใช้)</option></select></div><div className="setting-row"><div><strong>ข้อมูลที่ใช้อยู่: {sourceLabel}</strong><small>ข้อมูลเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่ได้ส่งไปที่ใด</small></div></div><div className="form-actions"><button className="secondary-button" onClick={()=>{ if(window.confirm('แทนที่ข้อมูลทั้งหมดด้วยข้อมูลตัวอย่าง?')) loadSample(); }}>โหลดข้อมูลตัวอย่าง</button><button className="secondary-button" onClick={()=>{ if(window.confirm('ล้างข้อมูลทั้งหมดในเครื่องนี้?')) clearAll(); }}>ล้างข้อมูลทั้งหมด</button></div></div></>;

  const pageMap = { home: HomePage(), income: IncomePage(), deductions: DeductionsPage(), calculator: CalculatorPage(), expenses: ExpensesPage(), chat: ChatPage(), reports: ReportsPage(), settings: SettingsPage() };
  const titles = {home:'หน้าแรก',income:'กรอกข้อมูลรายได้',deductions:'ค่าลดหย่อนภาษี',calculator:'คำนวณภาษี',expenses:'จัดการรายได้-ค่าใช้จ่าย',chat:'AI Tax Chat',reports:'รายงานและเอกสาร',settings:'ตั้งค่า'};

  return <div className="app-shell">
    {mobileNav && <button className="mobile-scrim" aria-label="ปิดเมนู" onClick={()=>setMobileNav(false)}></button>}
    <Sidebar/>
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label="เปิดเมนู" onClick={()=>setMobileNav(true)}><Menu size={21}/></button><div className="breadcrumb"><span>AI Tax Assistant</span><ChevronRight size={14}/><strong>{titles[page]}</strong></div><div className="topbar-right"><span className={`source-pill ${source==='user'?'user':''}`} title="ข้อมูลเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น">{sourceLabel}</span><span className="demo-pill"><span></span> Prototype</span><button className="avatar-button" disabled title="โปรไฟล์ผู้ใช้ — เร็ว ๆ นี้" aria-label="โปรไฟล์ผู้ใช้ (เร็ว ๆ นี้)"><Users size={17}/></button></div></header>
      <div className="page-content">{pageMap[page] || pageMap.home}</div>
      <footer className="footer"><div className="footer-brand"><Robot small/><span>AI Tax Assistant</span></div><span>ต้นแบบเพื่อสาธิต · ไม่ใช่บริการยื่นภาษี</span><a href="https://www.rd.go.th/" target="_blank" rel="noreferrer">กรมสรรพากร <ArrowUpRight size={13}/></a></footer>
    </main>
  </div>;
}

