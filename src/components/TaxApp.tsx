// @ts-nocheck
import "./tax-app.css";
import React, { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useTaxData, WELCOME } from '@/lib/tax-data';
import { useServerFn } from '@tanstack/react-start';
import { explainStep } from '@/lib/explain.functions';
import TaxReports from '@/components/TaxReports';
import { checkUserMessage } from '@/lib/chat-guard';
import { answerQuestion } from '@/lib/chat-answers';
import { evaluateChildren, newChild } from "@/lib/deductions";
import { askTaxChat } from '@/lib/chat.functions';
import { getSource } from '@/lib/tax-sources';
const chatLimit = { last: 0, count: 0 };
import { computeSummary, validateAmount, toAmount } from '@/lib/tax';
import { getRules, STATUS_LABEL, INCOME_CATEGORIES, DEDUCTION_GROUPS, DEDUCTION_ITEMS, resolveSource, newSource } from '@/lib/tax-rules';

import {
  Bot, Home, Wallet, Gift, Calculator, MessageCircle, FileText, Settings,
  ChartNoAxesCombined, ShieldCheck, Users, BriefcaseBusiness, Store,
  Laptop, ChevronRight, ChevronLeft, ArrowRight, ArrowUpRight, Send,
  CheckCircle2, CircleHelp, Download, Sparkles, Menu, X, HeartPulse,
  BookOpenCheck, ClipboardList, Landmark, FileCheck2, Lightbulb, LockKeyhole,
  Coins, Leaf, Heart, ArrowDown, UserRound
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

function AmountField({ label, value, onChange, placeholder, hint }) {
  const err = validateAmount(value);
  return <label>{label}<input type="number" inputMode="numeric" min="0" value={value} aria-invalid={!!err} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>{err ? <small className="field-error" role="alert">{err}</small> : hint ? <small className="field-hint">{hint}</small> : null}</label>;
}

export default function TaxApp({ page = 'home' }: { page?: string }) {
  const navigate = useNavigate();
  const [mobileNav, setMobileNav] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [chatError, setChatError] = useState('');
  const [chatMode, setChatMode] = useState('unknown');
  const { data, update, loadSample, clearAll, user, cloud, deleteCloudData } = useTaxData();
  const cloudLabel = { off: 'ไม่ได้ซิงก์', loading: 'กำลังโหลดจากบัญชี…', saving: 'กำลังบันทึก…', saved: 'บันทึกในบัญชีแล้ว', error: 'บันทึกไม่สำเร็จ ลองใหม่ภายหลัง' }[cloud];
  const signOut = async () => { const { supabase } = await import('@/integrations/supabase/client'); await supabase.auth.signOut(); };
  const { taxYear, userType, monthlySalary, bonus, otherIncome, selectedDeductions, deductionAmounts, messages, showDemo, documentChecks, source } = data;
  const chatInput = data.chatDraft;
  const setChatInput = v => update({ chatDraft: v }, false);
  const setTaxYear = v => update({ taxYear: v });
  const setUserType = v => update({ userType: v });
  const setMonthlySalary = v => update({ monthlySalary: v });
  const setBonus = v => update({ bonus: v });
  const setOtherIncome = v => update({ otherIncome: v });
  const setShowDemo = v => update({ showDemo: v }, false);
  const summary = computeSummary(data);
  const { annualIncome, salaryExpense, deductionTotal, taxableIncome, estimatedTax, hasErrors } = summary;
  const userTypeTitle = userTypes.find(u => u.id === userType)?.title || '';
  const sourceLabel = source === 'sample' ? 'ข้อมูลตัวอย่าง' : source === 'empty' ? 'ยังไม่มีข้อมูล' : 'ข้อมูลของคุณ (ในเครื่องนี้)';

  const go = (id) => { setMobileNav(false); navigate({ to: PATHS[id] || '/' }); window.scrollTo({ top: 0 }); };
  const scrollHome = (id) => {
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  const sendChat = (text = chatInput) => {
    const q = String(text).trim();
    if (thinking) return;
    const g = checkUserMessage(q);
    if (!g.ok) { setChatError(g.reason); return; }
    const now = Date.now();
    if (now - chatLimit.last < 2000) { setChatError('ส่งถี่เกินไป กรุณารอ 2 วินาที'); return; }
    if (chatLimit.count >= 30) { setChatError('ครบ 30 ข้อความแล้ว กรุณาเปิดหน้าใหม่หรือเริ่มแชทใหม่'); return; }
    chatLimit.last = now; chatLimit.count++;
    setChatError('');
    const history = [...messages.slice(1), { role: 'user', text: q }].map(m => ({ role: m.role, text: m.text }));
    update(d => ({ messages: [...d.messages, { role: 'user', text: q }], chatDraft: '' }), false);
    setThinking(true);
    const demoAnswer = () => { const a = answerQuestion(q, { taxYear, incomeCategories: data.incomeCategories }); return { role: 'assistant', text: a.text, sourceIds: a.sourceIds, needsVerification: a.needsVerification, demo: true }; };
    askTaxChat({ data: { messages: history, taxYear } })
      .then(r => {
        if (r.mode === 'demo') { setChatMode('demo'); update(d => ({ messages: [...d.messages, demoAnswer()] }), false); return; }
        if (!r.ok) { setChatError(r.text || 'ขออภัย ยังตอบไม่ได้ในขณะนี้'); return; }
        setChatMode('live');
        update(d => ({ messages: [...d.messages, { role: 'assistant', text: r.text, sourceIds: r.sources.map(s => s.id), needsVerification: r.needsVerification }] }), false);
      })
      .catch(() => { setChatMode('demo'); try { update(d => ({ messages: [...d.messages, demoAnswer()] }), false); } catch { setChatError('ขออภัย ยังตอบไม่ได้ในขณะนี้'); } })
      .finally(() => setThinking(false));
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
      {user ? <button className="nav-item" onClick={signOut}><span>ออกจากระบบ</span></button> : <Link to="/auth" className="nav-item" onClick={() => setMobileNav(false)}><span>เข้าสู่ระบบ / สมัคร</span></Link>}
    </div>
  </aside>;

  const Header = ({ eyebrow, title, subtitle, icon: Icon = Sparkles }) => <div className="page-heading">
    <div className="heading-icon"><Icon size={25}/></div>
    <div><div className="eyebrow">{eyebrow || 'AI TAX ASSISTANT'}</div><h1>{title}</h1><p>{subtitle}</p></div>
  </div>;

  const DemoBanner = () => showDemo && <div className="demo-banner"><CircleHelp size={18}/><span><strong>โหมดต้นแบบ:</strong> ข้อมูลและผลลัพธ์เป็นตัวอย่าง ยังไม่ใช่คำแนะนำหรือผลคำนวณสำหรับยื่นภาษีจริง</span><button aria-label="ปิดข้อความ" onClick={() => setShowDemo(false)}><X size={16}/></button></div>;

  const HomePage = () => <div className="home-page">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy">
        <span className="home-kicker"><Sparkles size={15}/> SABAI TAX GUIDE</span>
        <h1 id="home-title">เรื่องภาษี ไม่ต้องปวดหัว</h1>
        <p>เริ่มต้นจัดการภาษีของคุณได้ง่าย ๆ ทีละขั้นตอน</p>
        <div className="home-hero-actions">
          <button className="primary-button home-primary" onClick={() => go('income')}>เริ่มคำนวณภาษี <ArrowRight size={18}/></button>
          <button className="secondary-button home-secondary" onClick={() => scrollHome('home-steps')}>ดูวิธีใช้งาน <ArrowDown size={16}/></button>
        </div>
        <div className="home-trust-row"><span><ShieldCheck size={16}/> ข้อมูลตัวอย่างเท่านั้น</span><span><BookOpenCheck size={16}/> เริ่มทีละขั้น</span></div>
      </div>
      <div className="home-illustration" role="img" aria-label="ภาพประกอบเอกสารตรวจสอบ เครื่องคิดเลข และเหรียญ">
        <span className="illustration-leaf leaf-left"><Leaf size={31}/></span>
        <span className="illustration-leaf leaf-right"><Leaf size={25}/></span>
        <span className="illustration-heart"><Heart size={20} fill="currentColor"/></span>
        <div className="illustration-paper"><div className="paper-heading"><FileCheck2 size={18}/><span>รายการตรวจสอบ</span></div><div className="paper-row"><CheckCircle2 size={15}/><i/></div><div className="paper-row"><CheckCircle2 size={15}/><i/></div><div className="paper-row"><CircleHelp size={15}/><i/></div><span className="paper-stamp"><CheckCircle2 size={22}/></span></div>
        <div className="calculator-mascot"><Calculator size={43}/><span className="mascot-eyes"><i/><i/></span><span className="mascot-smile"/></div>
        <div className="illustration-coins"><Coins size={40}/></div>
        <span className="illustration-dot dot-one"/><span className="illustration-dot dot-two"/>
      </div>
    </section>

    <nav className="home-stepper" id="home-steps" aria-label="ขั้นตอนการใช้งาน">
      {[{label:'ข้อมูลของคุณ',action:()=>scrollHome('home-user-types')},{label:'รายได้',action:()=>go('income')},{label:'ค่าลดหย่อน',action:()=>go('deductions')},{label:'ตรวจสอบ',action:()=>go('calculator')},{label:'สรุปภาษี',action:()=>go('reports')}].map((step,index)=><button type="button" className={`home-step ${index===0?'active':''}`} aria-current={index===0?'step':undefined} key={step.label} onClick={step.action}><span className="home-step-number">{index+1}</span><span className="home-step-label">{step.label}</span></button>)}
    </nav>

    <section className="home-section" aria-labelledby="home-workflow-title">
      <div className="home-section-heading"><span className="home-section-eyebrow">ทีละขั้นตอน</span><h2 id="home-workflow-title">เริ่มต้นคำนวณภาษี</h2><p>จัดการภาษีได้ง่าย ๆ ในไม่กี่ขั้นตอน</p></div>
      <div className="home-flow-grid">
        <button type="button" className="home-flow-card" onClick={()=>scrollHome('home-user-types')}><span className="home-flow-icon mint"><UserRound size={25}/></span><span className="home-flow-copy"><strong>ข้อมูลผู้เสียภาษี</strong><small>เลือกประเภทผู้ใช้งานเพื่อเริ่มต้น โดยไม่ต้องกรอกข้อมูลระบุตัวตนจริง</small></span><ArrowRight size={18}/></button>
        <button type="button" className="home-flow-card" onClick={()=>go('income')}><span className="home-flow-icon peach"><Coins size={25}/></span><span className="home-flow-copy"><strong>รายได้ของคุณ</strong><small>ระบุรายได้ตัวอย่างตามหมวดมาตรา 40(1)–40(8)</small></span><ArrowRight size={18}/></button>
        <button type="button" className="home-flow-card" onClick={()=>go('deductions')}><span className="home-flow-icon lavender"><Gift size={25}/></span><span className="home-flow-copy"><strong>ค่าลดหย่อน</strong><small>ตอบคำถามและตรวจรายการที่นับแล้วหรือยังรอยืนยัน</small></span><ArrowRight size={18}/></button>
      </div>
    </section>

    <section id="home-user-types" className="home-section home-user-section" aria-labelledby="home-user-title">
      <div className="section-title"><div><h2 id="home-user-title">เลือกประเภทผู้ใช้งาน</h2><p>เริ่มจากลักษณะรายได้ของคุณ · เลือกได้ภายหลัง</p></div></div>
      <div className="user-grid">{userTypes.map(item => { const Icon = item.icon; return <button className={`user-card ${userType === item.id ? 'chosen' : ''}`} key={item.id} onClick={() => {setUserType(item.id); go('income')}}><span className={`icon-tile ${item.tint}`}><Icon size={23}/></span><strong>{item.title}</strong><small>{item.detail}</small><span className="card-arrow"><ArrowUpRight size={16}/></span></button>})}</div>
    </section>

    <section className="home-section home-tools-section" aria-labelledby="home-tools-title">
      <div className="section-title"><div><h2 id="home-tools-title">เครื่องมืออื่น ๆ ในแอป</h2><p>ทางลัดไปยังหน้าที่มีอยู่ในระบบ</p></div></div>
      <div className="feature-grid">
        {[{id:'expenses',icon:BriefcaseBusiness,title:'รายได้และค่าใช้จ่าย',desc:'ดูรายการตัวอย่างจากข้อมูลปัจจุบัน'},{id:'chat',icon:MessageCircle,title:'ถาม AI เรื่องภาษี',desc:'ถามคำถามและดูคำตอบพร้อมข้อจำกัด'},{id:'reports',icon:FileText,title:'เอกสารและรายงาน',desc:'ดูสรุปและรายการเอกสารที่ควรตรวจ'}].map(f => {const Icon=f.icon;return <button className="feature-card" key={f.id} onClick={()=>go(f.id)}><span className="feature-icon"><Icon size={21}/></span><span><strong>{f.title}</strong><small>{f.desc}</small></span><ChevronRight size={17}/></button>})}
      </div>
    </section>
    <div className="bottom-tip"><Lightbulb size={22}/><div><strong>เริ่มต้นง่าย ๆ ไม่ต้องรู้เรื่องภาษีมาก่อน</strong><p>ใช้ข้อมูลตัวอย่างเพื่อทดลองระบบ และตรวจสอบกฎกับแหล่งทางการก่อนนำไปใช้จริง</p></div></div>
    <div className="home-decorative-footer"><span className="home-footer-leaf left"><Leaf size={23}/></span><strong>Sabai Tax Guide อยู่เคียงข้างคุณเสมอ</strong><span className="home-footer-leaf right"><Leaf size={23}/></span><span className="home-hill hill-one"/><span className="home-hill hill-two"/></div>
  </div>;

  const R = getRules(taxYear);
  const RuleSourceBox = () => <div className={`notice ${R.allVerified ? '' : 'warning'}`} style={{marginTop:0}}><BookOpenCheck size={20}/><div><strong>กฎภาษีที่ใช้: ปี {R.year} · {R.allVerified ? STATUS_LABEL.verified : STATUS_LABEL.pending}</strong><p>{R.fallback || taxYear !== R.year ? `ยังไม่มีกฎของปี ${taxYear} ในระบบ จึงใช้ของปี ${R.year} และถือว่ารอตรวจสอบ · ` : ''}{taxYear === '2569' ? 'ปี 2569 ยังไม่มีคู่มือทางการ ทุกรายการจึง “รอตรวจสอบ” · ' : ''}แหล่งอ้างอิง: <a href={R.sourceUrl} target="_blank" rel="noreferrer">คู่มือกรมสรรพากร</a> · ตรวจทานล่าสุด {R.lastReviewed} · วันมีผลบังคับ: ไม่ระบุในแหล่งอ้างอิง</p></div></div>;

  const sources = data.incomeSources || [];
  const cats = data.incomeCategories || [];
  const setSources = fn => update(d => ({ incomeSources: fn(d.incomeSources || []) }));
  const patchSource = (id, p) => setSources(list => list.map(s => s.id === id ? { ...s, ...p } : s));
  const toggleCat = (id, on) => update(d => {
    const list = d.incomeSources || []; const c = d.incomeCategories || [];
    if (id === '40_1') return { incomeCategories: on ? [...c, id] : c.filter(x => x !== id) };
    return { incomeCategories: on ? [...c, id] : c.filter(x => x !== id), incomeSources: on ? (list.some(s => s.category === id) ? list : [...list, newSource(id)]) : list.filter(s => s.category !== id) };
  });
  const answer = (s, qid, value, cat) => { const idx = cat.questions.findIndex(q => q.id === qid); const next = {}; cat.questions.slice(0, idx).forEach(q => { if (s.answers[q.id]) next[q.id] = s.answers[q.id]; }); next[qid] = value; patchSource(s.id, { answers: next }); };
  const moveTo = (s, target) => update(d => ({ incomeCategories: Array.from(new Set([...(d.incomeCategories||[]), target])), incomeSources: (d.incomeSources||[]).map(x => x.id === s.id ? { ...x, category: target, answers: {} } : x) }));
  const sourceCard = (s) => { const cat = INCOME_CATEGORIES.find(c => c.id === s.category); if (!cat) return null; const res = resolveSource(s.category, s.answers);
    return <div className="deduction-card" key={s.id} style={{marginTop:12}}><div className="deduction-head"><span className="icon-tile blue"><Wallet size={18}/></span><div><h3>{cat.section} {cat.title}</h3><small>{cat.plain}</small></div></div>
      {cat.questions.slice(0, Math.max(1, res.shown)).map(q => <div key={q.id} className="q-block"><strong>{q.text}</strong><div className="q-options">{q.options.map(o => <button type="button" key={o.value} className={s.answers[q.id] === o.value ? 'on' : ''} aria-pressed={s.answers[q.id] === o.value} onClick={() => answer(s, q.id, o.value, cat)}>{o.label}</button>)}</div></div>)}
      {res.status === 'ask' && <small className="field-hint">ตอบคำถามด้านบนก่อน ระบบจะไม่เดาประเภทเงินได้แทนคุณ</small>}
      {res.status === 'redirect' && <div className="notice warning"><CircleHelp size={18}/><div><strong>อาจไม่ใช่หมวดนี้</strong><p>{res.message}</p>{res.redirect && <button className="text-button" onClick={() => moveTo(s, res.redirect)}>ย้ายไปหมวดที่แนะนำ <ChevronRight size={14}/></button>}</div></div>}
      {res.status === 'unsure' && <div className="notice warning"><CircleHelp size={18}/><div><strong>{STATUS_LABEL.pending}</strong><p>{res.message || 'ยังจัดประเภทไม่ได้ ระบบจะนับรายได้โดยยังไม่หักค่าใช้จ่าย'}</p></div></div>}
      {res.status === 'ok' && <small className="field-hint"><CheckCircle2 size={12}/> จัดประเภทได้แล้ว{res.excluded ? ' · รายการนี้จะไม่นำมารวมคำนวณ' : ''}</small>}
      <div className="money-split">
        {AmountField({ label: 'เงินได้พึงประเมิน (ก่อนหักใด ๆ) บาท/ปี', value: s.gross, onChange: v => patchSource(s.id, { gross: v }), placeholder: '0', hint: 'ยอดรวมที่ได้รับทั้งปี ตัวเลขสมมติ' })}
        {res.key === 'actual' && AmountField({ label: 'ค่าใช้จ่ายจริง (บาท/ปี)', value: s.actualCost, onChange: v => patchSource(s.id, { actualCost: v }), placeholder: '0', hint: 'ต้นทุนที่มีหลักฐาน' })}
        {AmountField({ label: 'ภาษีหัก ณ ที่จ่าย (บาท/ปี)', value: s.withheld, onChange: v => patchSource(s.id, { withheld: v }), placeholder: '0', hint: 'ดูจากหนังสือรับรอง 50 ทวิ ถ้ามี' })}
      </div>
      <div className="form-actions" style={{marginTop:6}}><button className="text-button" onClick={() => setSources(l => [...l, newSource(s.category)])}>+ เพิ่มอีกรายการในหมวดนี้</button><button className="text-button" onClick={() => setSources(l => l.filter(x => x.id !== s.id))}>ลบรายการนี้</button></div>
    </div>; };

  const IncomePage = () => <><Header title="กรอกข้อมูลรายได้" subtitle="ตอบคำถามทีละขั้นเพื่อจัดประเภทเงินได้ตามมาตรา 40(1)–40(8)" icon={Wallet}/><DemoBanner/>
    <div className="two-column"><div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>ปีภาษีและประเภทผู้ใช้</h3><p>กรอกตัวเลขสมมติหรือข้อมูลทดสอบเท่านั้น</p></div></div>
      <label>ปีภาษี<select value={taxYear} onChange={e=>setTaxYear(e.target.value)}><option value="2568">2568</option><option value="2569">2569 (รอตรวจสอบ)</option></select></label>
      <label>ประเภทผู้ใช้งาน<select value={userType} onChange={e=>setUserType(e.target.value)}>{userTypes.map(u=><option value={u.id} key={u.id}>{u.title}</option>)}</select></label>
      {RuleSourceBox()}
      <div className="panel-title" style={{marginTop:18}}><span className="step-number">2</span><div><h3>คุณมีรายได้แบบไหนบ้าง?</h3><p>เลือกได้มากกว่าหนึ่งข้อ ถ้าไม่แน่ใจให้เลือกข้อที่ใกล้ที่สุด แล้วตอบคำถามต่อ</p></div></div>
      {INCOME_CATEGORIES.map(c => { const on = c.id === '40_1' ? (cats.includes('40_1') || toAmount(monthlySalary) > 0 || toAmount(bonus) > 0) : cats.includes(c.id); return <label key={c.id} className="check-label cat-row"><input type="checkbox" checked={on} onChange={e => toggleCat(c.id, e.target.checked)}/><span><strong>{c.section} {c.title}</strong><small>{c.plain} · ตัวอย่าง: {c.examples}</small></span></label>; })}
      {(cats.includes('40_1') || toAmount(monthlySalary) > 0 || toAmount(bonus) > 0) && <div className="deduction-card" style={{marginTop:12}}><div className="deduction-head"><span className="icon-tile blue"><BriefcaseBusiness size={18}/></span><div><h3>40(1) เงินเดือน ค่าจ้างประจำ</h3><small>ค่าใช้จ่ายหักเหมาตามกฎของปีภาษี (ระบบคำนวณให้)</small></div></div><div className="money-split">
        {AmountField({ label: 'เงินเดือนรวมทั้งปี (บาท/ปี)', value: monthlySalary, onChange: setMonthlySalary, placeholder: 'เช่น 420000', hint: 'ก่อนหักภาษีและประกันสังคม · ถ้ารู้รายเดือนให้คูณ 12 ก่อนกรอก' })}
        {AmountField({ label: 'โบนัสรวมทั้งปี (บาท)', value: bonus, onChange: setBonus, placeholder: '0', hint: 'ไม่มีให้เว้นว่าง' })}
        {AmountField({ label: 'ภาษีหัก ณ ที่จ่ายจากเงินเดือน (บาท/ปี)', value: data.withheldTax || '', onChange: v => update({ withheldTax: v }), placeholder: '0', hint: 'ดูจาก 50 ทวิ' })}
      </div></div>}
      {sources.map(sourceCard)}
      {sources.length === 0 && toAmount(otherIncome) > 0 && AmountField({ label: 'รายได้อื่นทั้งปี (ข้อมูลเดิม ยังไม่ได้จัดประเภท)', value: otherIncome, onChange: setOtherIncome, placeholder: '0', hint: 'แนะนำให้เลือกหมวดด้านบนแทน' })}
      <div className="form-actions"><button className="secondary-button" onClick={()=>go('home')}><ChevronLeft size={16}/> ย้อนกลับ</button><button className="primary-button" onClick={()=>go('deductions')}>ต่อไป: ค่าลดหย่อน <ArrowRight size={16}/></button></div>
    </div><div className="panel soft-panel"><div className="mini-robot"><Robot/></div><h3>แยกให้ชัด 3 อย่าง</h3><p><strong>เงินได้พึงประเมิน</strong> = เงินที่ได้รับทั้งหมดก่อนหักอะไร · <strong>ค่าใช้จ่าย</strong> = ส่วนที่กฎให้หักตามประเภทเงินได้ (เหมาหรือตามจริง) · <strong>ภาษีหัก ณ ที่จ่าย</strong> = ภาษีที่ผู้จ่ายหักไว้แล้ว นำไปเครดิตตอนยื่นแบบ</p>
      <div className="summary-mini"><span>เงินได้พึงประเมินรวม</span><strong>฿ {money(annualIncome)}</strong><small>ค่าใช้จ่ายที่หักได้ (ประมาณ) ฿ {money(salaryExpense)} · ภาษีหัก ณ ที่จ่าย ฿ {money(summary.withheldTax)}</small></div>
      {summary.unclassifiedIncome.length > 0 && <div className="notice warning"><CircleHelp size={18}/><div><strong>{STATUS_LABEL.pending}</strong><p>ยังจัดประเภทไม่ครบ: {summary.unclassifiedIncome.join(', ')}</p></div></div>}
    </div></div>
  </>;

  const FACT_OPTS = [['yes','ใช่'],['no','ไม่ใช่'],['unsure','ไม่แน่ใจ']];
  const facts = data.deductionFacts || {};
  const setFact = (name, fid, v) => update(d => ({ deductionFacts: { ...(d.deductionFacts||{}), [name]: { ...((d.deductionFacts||{})[name]||{}), [fid]: v } } }));
  const STATE_LABEL = { counted: ['นับในการคำนวณ', ''], pending: ['ยังไม่นับ · รอยืนยันเงื่อนไข', 'warn'], ineligible: ['ไม่นับ · ไม่เข้าเงื่อนไข', 'bad'] };
  const st = (s) => R.allVerified ? s : 'pending';
  const FAMILY = ['บุตร', 'บิดามารดา', 'คู่สมรสไม่มีเงินได้'];
  const kids = data.children || [];
  const setKid = (id, k, v) => update(d => ({ children: (d.children||[]).map(c => c.id === id ? { ...c, [k]: v } : c), deductionFacts: d.deductionFacts || {} }));
  const kidRes = evaluateChildren(kids, taxYear, R.v).results;
  const KID_STATE = { eligible: ['ได้สิทธิ', ''], pending: ['ต้องตรวจสอบเพิ่มเติม', 'warn'], ineligible: ['ไม่ได้สิทธิ', 'bad'] };
  const AnsRow = (c, k, q) => <div className="q-block"><strong>{q}</strong><div className="q-options">{FACT_OPTS.map(([v,l]) => <button type="button" key={v} className={c[k] === v ? 'on' : ''} aria-pressed={c[k] === v} onClick={() => setKid(c.id, k, v)}>{l}</button>)}</div></div>;
  const ChildrenForm = () => <div className="q-block">
    <small className="field-hint">กรอกบุตรทุกคน (รวมคนที่อาจไม่ได้สิทธิ) เพื่อให้ระบบนับลำดับบุตรได้ถูกต้อง ไม่ต้องใช้เลขบัตรประชาชน</small>
    {kids.map((c, i) => { const r = kidRes[i]; return <div key={c.id} className="q-block" style={{borderTop:'1px solid var(--border)',paddingTop:10}}>
      <strong>บุตรคนที่ {i+1}{r?.order ? ` (ลำดับตามปีเกิด: ${r.order})` : ''}</strong>
      <label className="q-block"><span>ความสัมพันธ์</span><select aria-label={`ความสัมพันธ์ บุตรคนที่ ${i+1}`} value={c.relation} onChange={e=>setKid(c.id,'relation',e.target.value)}><option value="">เลือก</option><option value="own">บุตรชอบด้วยกฎหมายของฉัน</option><option value="spouse">บุตรชอบด้วยกฎหมายของคู่สมรส</option><option value="adopted">บุตรบุญธรรม</option></select></label>
      <label className="q-block"><span>ปีเกิด (พ.ศ.)</span><input className="amount-input" aria-label={`ปีเกิด บุตรคนที่ ${i+1}`} inputMode="numeric" maxLength={4} placeholder="เช่น 2562" value={c.birthYear} onChange={e=>setKid(c.id,'birthYear',e.target.value.replace(/\D/g,''))}/></label>
      {r?.age != null && r.age >= 20 && r.age <= 25 && AnsRow(c, 'studying', 'กำลังเรียนระดับอุดมศึกษาหรือไม่')}
      {AnsRow(c, 'lowIncome', 'เงินได้ของบุตรในปีก่อนหน้าไม่ถึง 30,000 บาทใช่หรือไม่')}
      {AnsRow(c, 'supported', 'บุตรอยู่ในความอุปการะของคุณใช่หรือไม่')}
      {r && <><span className={`state-chip ${KID_STATE[r.status][1]}`}>{KID_STATE[r.status][0]} · ฿ {money(r.amount)}</span><ul className="evidence-list">{r.reasons.map(x => <li key={x}>{x}</li>)}</ul></>}
      <button type="button" className="secondary-button" onClick={()=>update(d=>({children:(d.children||[]).filter(x=>x.id!==c.id)}))}>ลบบุตรคนนี้</button>
    </div>; })}
    <button type="button" className="secondary-button" onClick={()=>update(d=>({children:[...(d.children||[]), newChild()], deductionFacts: d.deductionFacts || {}}))}>+ เพิ่มบุตร</button>
  </div>;
  const DeductionsPage = () => <><Header title="ตรวจสอบค่าลดหย่อนภาษี" subtitle={`จัดตามหมวด สำหรับปีภาษี ${taxYear}`} icon={Gift}/><DemoBanner/>
    <div className="notice"><ShieldCheck size={20}/><div><strong>เลือกแล้ว ≠ ได้สิทธิ</strong><p>การติ๊กเลือกไม่ได้แปลว่าใช้สิทธิได้ ระบบจะนับยอดเมื่อคุณตอบ “ใช่” ครบทุกเงื่อนไขเท่านั้น ถ้ามีข้อใด “ไม่แน่ใจ” จะยังไม่นับ</p></div></div>
    {RuleSourceBox()}
    {DEDUCTION_GROUPS.map(g => { const items = DEDUCTION_ITEMS.filter(i => i.group === g.id); if (!items.length) return null; return <div key={g.id} style={{marginTop:18}}><div className="section-title" style={{marginTop:0}}><div><h2>{g.title}</h2></div></div><div className="deduction-grid">
      {items.map(item => { const on = item.auto || selectedDeductions.includes(item.name); const val = deductionAmounts[item.name] ?? ''; const err = on && !item.auto ? validateAmount(val) : null; const state = item.auto ? 'counted' : summary.deductionStatus[item.name];
        return <div className="deduction-card" key={item.name}>
          <div className="deduction-row"><label className="check-label"><input type="checkbox" checked={on} disabled={item.auto} onChange={e=>{const c=e.target.checked;update(d=>({selectedDeductions:c?[...d.selectedDeductions,item.name]:d.selectedDeductions.filter(n=>n!==item.name)}));}}/><span><strong>{item.name}</strong></span></label>{!item.auto && !FAMILY.includes(item.name) && <input className="amount-input" aria-label={`จำนวนเงิน ${item.name} (บาท)`} aria-invalid={!!err} disabled={!on} type="number" inputMode="numeric" min="0" placeholder="0" value={val} onChange={e=>{const v=e.target.value;update(d=>({deductionAmounts:{...d.deductionAmounts,[item.name]:v}}));}}/>}</div>
          {err && <small className="field-error" role="alert">{err}</small>}
          <small className="field-hint">{item.plain}</small>
          <small className="field-hint">วงเงิน: {item.limitText} <span className={`rule-badge ${st(item.limitStatus)}`}>{STATUS_LABEL[st(item.limitStatus)]}</span></small>
          {!item.auto && <small className="field-hint">เงื่อนไข: <span className={`rule-badge ${st(item.conditionsStatus)}`}>{STATUS_LABEL[st(item.conditionsStatus)]}</span></small>}
          {on && !item.auto && <>
            {item.name === 'บุตร' ? ChildrenForm() : item.facts.map(fq => <div key={fq.id} className="q-block"><strong>{fq.text}</strong><div className="q-options">{FACT_OPTS.map(([v,l]) => <button type="button" key={v} className={facts[item.name]?.[fq.id] === v ? 'on' : ''} aria-pressed={facts[item.name]?.[fq.id] === v} onClick={() => setFact(item.name, fq.id, v)}>{l}</button>)}</div></div>)}
            {item.name === 'บิดามารดา' && <label className="q-block"><strong>จำนวนบิดามารดาที่เข้าเงื่อนไขทุกข้อ (รวมของคู่สมรสได้เมื่อคู่สมรสไม่มีเงินได้)</strong><select aria-label="จำนวนบิดามารดา" value={facts[item.name]?.count ?? ''} onChange={e=>setFact(item.name,'count',e.target.value)}><option value="">เลือกจำนวน</option>{[1,2,3,4].map(n=><option key={n} value={n}>{n} คน</option>)}</select></label>}
            {FAMILY.includes(item.name) && <small className="field-hint">ยอดที่ระบบคำนวณให้: <strong>฿ {money(state === 'counted' ? (summary.appliedDeductions?.[item.name] ?? 0) : 0)}</strong> (ไม่ต้องกรอกยอดเอง)</small>}
            {state && <span className={`state-chip ${STATE_LABEL[state][1]}`}>{STATE_LABEL[state][0]}</span>}
            <div className="q-block"><strong>หลักฐาน/ข้อมูลที่ควรตรวจ</strong><ul className="evidence-list">{item.evidence.map(e => <li key={e}>{e}</li>)}</ul><small className="field-hint">ไม่ต้องอัปโหลดเอกสารในต้นแบบนี้</small></div>
          </>}
        </div>; })}
    </div></div>; })}
    {(() => { const names = [...DEDUCTION_ITEMS.filter(i => i.auto).map(i => i.name), ...selectedDeductions.filter(n => !DEDUCTION_ITEMS.find(i => i.name === n)?.auto)]; const grp = { counted: [], pending: [], ineligible: [] }; names.forEach(n => { const s = DEDUCTION_ITEMS.find(i => i.name === n)?.auto ? 'counted' : (summary.deductionStatus[n] || 'pending'); (grp[s] || grp.pending).push(n); }); return <div className="panel" style={{marginTop:18}}><h3>สรุปค่าลดหย่อนที่เลือก</h3>
      <div className="q-block"><strong>นับแล้ว</strong>{grp.counted.length ? <ul className="evidence-list">{grp.counted.map(n => <li key={n}>{n} · ฿ {money(summary.appliedDeductions?.[n] ?? Number(deductionAmounts[n] || 0))}</li>)}</ul> : <small className="field-hint">ยังไม่มี</small>}</div>
      <div className="q-block"><strong>รอตรวจสอบเพิ่มเติม (ยังไม่นับ)</strong>{grp.pending.length ? <ul className="evidence-list">{grp.pending.map(n => <li key={n}>{n}</li>)}</ul> : <small className="field-hint">ไม่มี</small>}</div>
      {grp.ineligible.length > 0 && <div className="q-block"><strong>ไม่เข้าเงื่อนไข</strong><ul className="evidence-list">{grp.ineligible.map(n => <li key={n}>{n}</li>)}</ul></div>}
      <small className="field-hint">ตัวอย่างเพื่อทดลองระบบ — ยังไม่ยืนยันความถูกต้องทางภาษี</small></div>; })()}
    <div className="sticky-summary"><div><small>ค่าลดหย่อนที่นับแล้ว · รอยืนยันอีก ฿ {money(summary.pendingDeductionPotential)}</small><strong>฿ {money(deductionTotal)}</strong></div><button className="primary-button" onClick={()=>go('calculator')}>ดูตัวอย่างคำนวณ <ArrowRight size={16}/></button></div>
  </>;

  const CalcBlocked = () => <><Header title="คำนวณภาษี" subtitle="ดูตัวอย่างวิธีสรุปรายได้ ค่าใช้จ่าย และค่าลดหย่อน" icon={Calculator}/><DemoBanner/><div className="panel empty-state"><span className="icon-tile blue"><Calculator size={22}/></span>{hasErrors ? <><h3>มีข้อมูลที่กรอกไม่ถูกต้อง</h3><p>กรุณาแก้ไขช่องที่มีข้อความสีแดงในหน้ารายได้หรือค่าลดหย่อนก่อน แล้วระบบจะแสดงตัวอย่างการคำนวณ</p><div className="form-actions" style={{justifyContent:'center'}}><button className="secondary-button" onClick={()=>go('income')}>ตรวจหน้ารายได้</button><button className="primary-button" onClick={()=>go('deductions')}>ตรวจหน้าค่าลดหย่อน</button></div></> : <><h3>ยังไม่มีข้อมูลรายได้</h3><p>กรอกรายได้ก่อน เพื่อดูตัวอย่างการคำนวณทีละขั้น</p><button className="primary-button" onClick={()=>go('income')}>ไปกรอกข้อมูลรายได้ <ArrowRight size={16}/></button></>}</div></>;

  const VerifyNotice = () => <div className="notice warning" role="note"><CircleHelp size={20}/><div><strong>ตัวอย่างเพื่อทดลองระบบ — ยังไม่ยืนยันความถูกต้องทางภาษี</strong><p>ตัวเลขคำนวณด้วยสูตรที่เขียนไว้ชัดเจนในระบบ (ไม่ใช้ AI คำนวณ) แต่กฎและกรณีทดสอบยังไม่ผ่านการตรวจโดยผู้เชี่ยวชาญภาษี ห้ามใช้ยื่นภาษีจริง</p></div></div>;
  const CalculatorPage = () => summary.yearBlocked ? <><Header title="คำนวณภาษี" subtitle="ต้องเลือกปีภาษีก่อน" icon={Calculator}/><VerifyNotice/><div className="panel empty-state"><h3>ยังไม่มีกฎภาษีของปีที่เลือก</h3><p>ระบบจะไม่นำกฎของปีอื่นมาใช้แทน กรุณาเลือกปีภาษีที่หน้ารายได้</p><button className="primary-button" onClick={()=>go('income')}>เลือกปีภาษี <ArrowRight size={16}/></button></div></> : (hasErrors || annualIncome <= 0) ? CalcBlocked() : <><Header title="คำนวณภาษี" subtitle={`ปีภาษี ${taxYear} · แสดงทุกขั้นตอน`} icon={Calculator}/><DemoBanner/><VerifyNotice/>{RuleSourceBox()}
    <div className="result-banner"><div><span className="pill pill-white">ประมาณการ · ปีภาษี {taxYear}</span><h2>฿ {money(estimatedTax)}</h2><p>{summary.balance > 0 ? `ต้องชำระเพิ่มประมาณ ฿ ${money(summary.balance)}` : summary.balance < 0 ? `อาจได้คืนประมาณ ฿ ${money(-summary.balance)}` : 'ไม่ต้องชำระเพิ่มและไม่มียอดคืน'} (หลังหักภาษีหัก ณ ที่จ่าย)</p></div><div className="result-graphic"><Calculator size={50}/></div></div>
    <div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>จากเงินได้ถึงเงินได้สุทธิ</h3><p>ยอดด้านล่างเป็นการแยกรายการ ไม่ใช่การยืนยันสิทธิ</p></div></div>
      <div className="calculation-row"><span>เงินได้ 40(1) เงินเดือน + โบนัส</span><strong>฿ {money(summary.grossSalary)}</strong></div>
      <div className="calculation-row"><span>เงินได้ประเภทอื่น 40(2)–40(8)</span><strong>฿ {money(summary.grossOther)}</strong></div>
      <div className="calculation-row"><span>รวมเงินได้พึงประเมิน</span><strong>฿ {money(annualIncome)}</strong></div>
      <div className="calculation-row"><span>หักค่าใช้จ่ายตามประเภทเงินได้</span><strong>− ฿ {money(salaryExpense)}</strong></div>
      <div className="calculation-row"><span>หักค่าลดหย่อน (รวมส่วนตัว)</span><strong>− ฿ {money(deductionTotal)}</strong></div>
      {summary.pendingDeductionPotential > 0 && <div className="calculation-row"><span>ค่าลดหย่อนรอยืนยันสิทธิ (ยังไม่นับ)</span><strong>฿ {money(summary.pendingDeductionPotential)}</strong></div>}
      <div className="calculation-row total"><span>เงินได้สุทธิ</span><strong>฿ {money(taxableIncome)}</strong></div><ExplainBox step={1} title="จากเงินได้ถึงเงินได้สุทธิ" lines={[`เงินได้ 40(1): ${money(summary.grossSalary)} บาท`,`เงินได้ 40(2)-40(8): ${money(summary.grossOther)} บาท`,`รวมเงินได้พึงประเมิน: ${money(annualIncome)} บาท`,`หักค่าใช้จ่าย: ${money(salaryExpense)} บาท`,`หักค่าลดหย่อนรวมส่วนตัว: ${money(deductionTotal)} บาท`,`ค่าลดหย่อนรอยืนยัน (ไม่นับ): ${money(summary.pendingDeductionPotential)} บาท`,`เงินได้สุทธิ: ${money(taxableIncome)} บาท`]}/></div>
    <div className="panel"><div className="panel-title"><span className="step-number">2</span><div><h3>ภาษีตามขั้นบันได</h3><p>คำนวณทีละขั้นจากเงินได้สุทธิ</p></div></div>
      {summary.bracketRows.length === 0 ? <p className="small-note">เงินได้สุทธิเป็น 0 จึงไม่มีภาษีตามขั้นบันได</p> : summary.bracketRows.map((b,i)=><div className="calculation-row" key={i}><span>฿ {money(b.from)} – {money(b.to)} × {Math.round(b.rate*100)}%</span><strong>฿ {money(b.tax)}</strong></div>)}
      <div className="calculation-row total"><span>รวมภาษีขั้นบันได</span><strong>฿ {money(summary.taxByBrackets)}</strong></div>
      {summary.altTax > 0 && <div className="calculation-row"><span>วิธี 0.5% ของเงินได้ประเภทอื่น (เทียบ)</span><strong>฿ {money(summary.altTax)}</strong></div>}
      <div className="calculation-row"><span>วิธีที่ใช้</span><strong>{summary.method === 'alt-0.5%' ? 'วิธี 0.5%' : 'ขั้นบันได'}</strong></div><ExplainBox step={2} title="ภาษีตามขั้นบันได" lines={[`เงินได้สุทธิ: ${money(taxableIncome)} บาท`,...summary.bracketRows.map(x=>`ช่วง ${money(x.from)}-${money(x.to)} อัตรา ${Math.round(x.rate*100)}% ภาษี ${money(x.tax)} บาท`),`รวมภาษีขั้นบันได: ${money(summary.taxByBrackets)} บาท`,`วิธี 0.5% (เทียบ): ${money(summary.altTax)} บาท`,`วิธีที่ใช้: ${summary.method==='alt-0.5%'?'วิธี 0.5%':'ขั้นบันได'}`]}/></div>
    <div className="panel"><div className="panel-title"><span className="step-number">3</span><div><h3>หักภาษีที่ถูกหักไว้แล้ว</h3><p>เครดิตภาษีอื่น ๆ ยังไม่รองรับ</p></div></div>
      <div className="calculation-row"><span>ภาษีที่คำนวณได้</span><strong>฿ {money(estimatedTax)}</strong></div>
      <div className="calculation-row"><span>หักภาษีหัก ณ ที่จ่าย</span><strong>− ฿ {money(summary.withheldTax)}</strong></div>
      <div className="calculation-row total"><span>{summary.balance < 0 ? 'ยอดที่อาจได้คืน' : 'ยอดที่ต้องชำระเพิ่ม'}</span><strong>฿ {money(Math.abs(summary.balance))}</strong></div><ExplainBox step={3} title="หักภาษีที่ถูกหักไว้แล้ว" lines={[`ภาษีที่คำนวณได้: ${money(estimatedTax)} บาท`,`ภาษีหัก ณ ที่จ่าย: ${money(summary.withheldTax)} บาท`,`${summary.balance<0?'ยอดที่อาจได้คืน':'ยอดที่ต้องชำระเพิ่ม'}: ${money(Math.abs(summary.balance))} บาท`,...summary.notes.map(n=>`ข้อสังเกต: ${n}`)]}/>
      {summary.notes.length > 0 && <div className="notice warning"><CircleHelp size={20}/><div><strong>ข้อสังเกตจากระบบ</strong>{summary.notes.map((n,i)=><p key={i}>• {n}</p>)}</div></div>}
      <div className="form-actions"><button className="secondary-button" onClick={()=>go('income')}><ChevronLeft size={16}/> แก้ไขรายได้</button><button className="primary-button" onClick={()=>go('reports')}>ดูรายการเอกสาร <ArrowRight size={16}/></button></div></div>
  </>;

  const ChatPage = () => <><Header title="AI Tax Consultant" subtitle="ถามเรื่องภาษีด้วยภาษาที่เข้าใจง่าย" icon={MessageCircle}/><DemoBanner/>
    <div className="chat-layout"><div className="chat-panel"><div className="chat-top"><Robot/><div><strong>AI Tax Assistant</strong><small><span className="status-dot"></span> {chatMode==='live'?'เชื่อมต่อ AI แล้ว: ตอบจากแหล่งอ้างอิงที่ตรวจทานแล้วเท่านั้น ยังไม่ใช่คำปรึกษาทางการ':chatMode==='demo'?'โหมดตัวอย่าง: บริการ AI ไม่พร้อม คำตอบเป็นข้อความที่เตรียมไว้':'AI ตอบจากแหล่งอ้างอิงที่ตรวจทานแล้ว หากบริการไม่พร้อมจะใช้คำตอบตัวอย่าง'}</small></div>{messages.length>1 && <button className="text-button" onClick={()=>update({messages:[WELCOME]},false)}>เริ่มแชทใหม่</button>}</div><div className="chat-messages">{messages.map((m,i)=><div key={i} className={`message ${m.role}`}><div className="message-avatar">{m.role==='assistant'?<Bot size={17}/>:<Users size={17}/>}</div><div className="message-bubble">{m.role==='assistant'&&m.demo&&<small className="field-hint" style={{display:'block',marginBottom:4}}>คำตอบตัวอย่าง (demo) — ไม่ได้มาจาก AI</small>}{m.text}{m.role==='assistant' && (m.sourceIds?.length ? <small className="field-hint" style={{display:'block',marginTop:6}}>แหล่งอ้างอิง: {m.sourceIds.map(id=>getSource(id)).filter(Boolean).map(src=><a key={src.id} href={src.url} target="_blank" rel="noreferrer" style={{display:'block'}}>{src.title}{src.taxYear?` · ปีภาษี ${src.taxYear}`:''} · ตรวจล่าสุด {src.lastReviewed}{src.status==='pending'?' · รอตรวจสอบ':''}</a>)}</small> : null)}{m.role==='assistant' && m.needsVerification && i>0 && <small className="field-hint" style={{display:'block'}}>ต้องตรวจสอบเพิ่มเติมกับกรมสรรพากร</small>}</div></div>)}{thinking && <div className="message assistant"><div className="message-avatar"><Bot size={17}/></div><div className="message-bubble typing">กำลังเตรียมข้อความ…</div></div>}</div><div className="suggested-questions"><span>ลองถามคำถามเหล่านี้</span>{['เงินเดือนต้องเสียภาษีไหม?','พ่อแม่ลดหย่อนภาษีได้หรือไม่?','ขายของออนไลน์ต้องเตรียมอะไรบ้าง?'].map(q=><button key={q} disabled={thinking} onClick={()=>sendChat(q)}>{q}<ArrowUpRight size={14}/></button>)}</div>{chatError && <small className="field-error" role="alert" style={{padding:'0 16px'}}>{chatError}</small>}<form className="chat-input" onSubmit={e=>{e.preventDefault();sendChat()}}><input value={chatInput} maxLength={500} onChange={e=>{setChatInput(e.target.value); if(chatError) setChatError('');}} placeholder="พิมพ์คำถามเกี่ยวกับภาษี (ห้ามใส่เลขบัตรประชาชน)..." aria-label="พิมพ์คำถาม"/><button className="send-button" type="submit" disabled={thinking||!chatInput.trim()} aria-label="ส่งคำถาม"><Send size={18}/></button></form></div><aside className="chat-aside"><div className="panel"><span className="icon-tile blue"><BookOpenCheck size={20}/></span><h3>คำตอบที่ดีควรมีอะไร?</h3><ul className="check-list"><li><CheckCircle2/> อธิบายด้วยภาษาง่าย</li><li><CheckCircle2/> ถามข้อมูลเพิ่มเมื่อจำเป็น</li><li><CheckCircle2/> แสดงแหล่งอ้างอิงทางการ</li><li><CheckCircle2/> ระบุข้อจำกัดให้ชัดเจน</li></ul></div><div className="panel"><span className="icon-tile green"><LockKeyhole size={20}/></span><h3>อย่าใส่ข้อมูลส่วนตัวจริง</h3><p>ในต้นแบบนี้ไม่ควรพิมพ์เลขบัตรประชาชน ข้อมูลบัญชีธนาคาร หรือเอกสารภาษีจริง</p></div></aside></div>
  </>;

  const ExpensesPage = () => <><Header title="จัดการรายได้และค่าใช้จ่าย" subtitle="ตัวอย่างการจัดหมวดหมู่รายได้และค่าใช้จ่าย" icon={BriefcaseBusiness}/><DemoBanner/><div className="panel"><div className="panel-title"><span className="step-number">1</span><div><h3>รายการตัวอย่าง</h3><p>ข้อมูลสาธิตเพื่อทดลองหน้าจอเท่านั้น</p></div></div>{[{name:'เงินเดือน',type:'รายได้',amount:monthlySalary?Number(monthlySalary):0},{name:'โบนัส',type:'รายได้',amount:Number(bonus||0)},{name:'รายได้อื่น',type:'รายได้',amount:Number(otherIncome||0)}].map((x,i)=><div className="expense-row" key={x.name}><span className="expense-symbol"><Wallet size={18}/></span><div className="expense-main"><strong>{x.name}</strong><small>{x.type} · ข้อมูลจำลอง</small></div><strong>฿ {money(x.amount)}</strong></div>)}<div className="calculation-row total"><span>รวมรายได้ที่บันทึก</span><strong>฿ {money(annualIncome)}</strong></div><button className="primary-button" onClick={()=>go('income')}>แก้ไขข้อมูลรายได้ <ArrowRight size={16}/></button></div></>;

  const ReportsPage = () => <><Header title="รายงานและเอกสาร" subtitle="ดูรายการข้อมูลและเอกสารที่ควรตรวจสอบก่อนยื่นแบบ" icon={FileText}/><DemoBanner/><TaxReports result={summary}/></>;

  const SettingsPage = () => <><Header title="ตั้งค่า" subtitle="ตัวเลือกทั่วไปสำหรับต้นแบบ" icon={Settings}/><div className="panel settings-panel"><div className="setting-row"><div><strong>แสดงคำเตือนโหมดต้นแบบ</strong><small>เตือนว่าข้อมูลและผลคำนวณเป็นตัวอย่าง</small></div><input type="checkbox" aria-label="แสดงคำเตือนโหมดต้นแบบ" checked={showDemo} onChange={e=>setShowDemo(e.target.checked)}/></div><div className="setting-row"><div><strong>ปีภาษีที่เลือก</strong><small>ใช้แสดงในหน้าสรุป ยังไม่เปลี่ยนสูตรคำนวณ</small></div><select aria-label="ปีภาษี" value={taxYear} onChange={e=>setTaxYear(e.target.value)}><option value="2568">2568</option><option value="2569">2569 (ต้องตรวจสอบกฎที่ใช้)</option></select></div><div className="setting-row"><div><strong>ข้อมูลที่ใช้อยู่: {sourceLabel}</strong><small>{user ? 'ข้อมูลบันทึกในบัญชีของคุณและในเบราว์เซอร์นี้' : 'ข้อมูลเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น ไม่ได้ส่งไปที่ใด'}</small></div></div><div className="setting-row"><div><strong>บัญชี: {user ? (user.email || 'เข้าสู่ระบบแล้ว') : 'ยังไม่ได้เข้าสู่ระบบ'}</strong><small>{user ? cloudLabel : 'ไม่บังคับ — เข้าสู่ระบบเพื่อเปิดข้อมูลจากเครื่องอื่น'}</small></div>{user ? <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button className="secondary-button" onClick={signOut}>ออกจากระบบ</button><button className="secondary-button" onClick={async()=>{ if(window.confirm('ลบข้อมูลภาษีที่บันทึกในบัญชีถาวร?')) window.alert((await deleteCloudData()) ? 'ลบข้อมูลในบัญชีแล้ว' : 'ลบไม่สำเร็จ ลองใหม่อีกครั้ง'); }}>ลบข้อมูลในบัญชี</button></div> : <Link to="/auth" className="secondary-button">เข้าสู่ระบบ</Link>}</div><div className="form-actions"><button className="secondary-button" onClick={()=>{ if(window.confirm('แทนที่ข้อมูลทั้งหมดด้วยข้อมูลตัวอย่าง?')) loadSample(); }}>โหลดข้อมูลตัวอย่าง</button><button className="secondary-button" onClick={()=>{ if(window.confirm('ล้างข้อมูลทั้งหมดในเครื่องนี้?')) clearAll(); }}>ล้างข้อมูลทั้งหมด</button></div></div></>;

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


function ExplainBox({ step, title, lines }) {
  const run = useServerFn(explainStep);
  const [text, setText] = useState('');
  const [state, setState] = useState('idle');
  const key = lines.join('|');
  const [forKey, setForKey] = useState('');
  const ask = async () => {
    setState('loading');
    try { const r = await run({ data: { step, title, lines } }); setText(r.text); setState(r.ok ? 'done' : 'error'); setForKey(key); }
    catch { setText('ยังสร้างคำอธิบายไม่ได้ ลองใหม่อีกครั้ง'); setState('error'); }
  };
  const stale = state === 'done' && forKey !== key;
  return <div className="notice" style={{marginTop:12}}><Bot size={20}/><div style={{flex:1}}>
    <strong>คำอธิบายจาก AI (ขั้นที่ {step})</strong>
    <p className="small-note">AI อธิบายจากตัวเลขในหน้านี้เท่านั้น ไม่ได้คำนวณภาษี · ตัวอย่างเพื่อทดลองระบบ — ยังไม่ยืนยันความถูกต้องทางภาษี</p>
    {state === 'loading' && <p>กำลังเขียนคำอธิบาย…</p>}
    {(state === 'done' || state === 'error') && <p role={state==='error'?'alert':undefined} style={{whiteSpace:'pre-wrap'}}>{text}</p>}
    {stale && <p className="small-note">ตัวเลขเปลี่ยนแล้ว กดอธิบายใหม่</p>}
    <button type="button" className="secondary-button" disabled={state==='loading'} onClick={ask}>{state==='idle'?'อธิบายขั้นนี้':'อธิบายใหม่'}</button>
  </div></div>;
}
