# Sabai Tax Guide: legal income classifications and safer tax workflow

## Scope and approval
Update this existing project only. Modernize the existing workflow while retaining its blue-and-white identity, Thai typography, routes, navigation, working features and saved-data format. No source-code changes have been made for this request. Implementation starts only after approval.

## Findings confirmed by inspection
- `/income` already offers eight checkbox rows and multiple sources for 40(2)–40(8), but uses shortened titles. 40(1) uses separate annual salary/bonus fields rather than multiple employer records.
- The source model currently stores `id`, `category`, `answers`, `gross`, `actualCost` and `withheld`; there are no source/payor or evidence-reference fields.
- 40(3) currently groups goodwill, royalties and annuities into one answer. 40(4) groups interest, dividends and fund gains and permits exclusion with a generic yes/no choice, without subtype-specific eligibility checks.
- Current questions redirect professional or business work to another category, but do not capture the full fact-based distinction requested. Legacy untyped other income defaults to 40(2) in the engine.
- The engine computes estimates for the pending 2569 ruleset using 2568 values. Unclassified income is included without expenses. Deduction calculation does not consistently gate on rule/condition verification status; reports flag some pending conditions but still show amounts.
- Reports already derive from current shared data and `computeSummary`; checklist identities depend on the related facts and year. Preserve this single-engine arrangement.

## Official references and date handling
All five supplied pages were read:
- [Revenue Code, Section 40](https://www.rd.go.th/5937.html): legal classification wording, including 40(4)(ก)–(ฌ) and the contract-breach branches of 40(5).
- [Forms entry page](https://www.rd.go.th/62292.html): currently presents 2569 forms, including PND.94 and its instructions, but does not list annual PND.90/91 instructions in the retrieved content.
- [2568 forms](https://www.rd.go.th/67335.html): lists annual PND.90/91 and their instructions; page updated 17 July 2026.
- [Filing guidance](https://www.rd.go.th/558.html): explains PND.90, PND.91 and half-year PND.94; page updated 13 February 2023. Do not treat older deadline information as a current-year extension announcement.
- [Classification clarification](https://www.rd.go.th/62149.html): explicitly headed tax year 2563. Use its fact-based comparison tables as explanatory reference, not as proof of current-year rates or a universal freelance classification.

**Default:** retain the selected year. Use 2568 for annual calculations only after reviewing its annual instructions; keep 2569 annual calculations blocked until annual instructions are available and reviewed. The available 2569 half-year instructions do not authorize carrying forward annual rules. PND.94 guidance is informational in this scope, not a new half-year calculator.

Record each source's title, URL, applicable year/period, published/updated date when stated, actual review date, and precise rule/page reference. Never invent an effective date or promote every item because its source is official.

## 1. Legal category selector and modern presentation
Make `/income` prominently titled **ประเภทเงินได้พึงประเมิน**. Replace the cramped rows with accessible multi-select cards/rows, each opening its detail section:
1. มาตรา 40(1) เงินได้เนื่องจากการจ้างแรงงาน
2. มาตรา 40(2) เงินได้เนื่องจากหน้าที่หรือตำแหน่งงานที่ทำ หรือจากการรับทำงานให้
3. มาตรา 40(3) ค่าแห่งกู๊ดวิลล์ ค่าแห่งลิขสิทธิ์หรือสิทธิอย่างอื่น เงินรายปีจากพินัยกรรม/นิติกรรม/คำพิพากษาตามเงื่อนไขกฎหมาย
4. มาตรา 40(4) ดอกเบี้ย เงินปันผล และผลประโยชน์จากการลงทุนตามที่กฎหมายกำหนด
5. มาตรา 40(5) เงินหรือประโยชน์จากการให้เช่าทรัพย์สิน และการผิดสัญญาเช่าซื้อ/ซื้อขายเงินผ่อนตามกฎหมาย
6. มาตรา 40(6) เงินได้จากวิชาชีพอิสระตามกฎหมาย
7. มาตรา 40(7) เงินได้จากการรับเหมาที่ผู้รับเหมาต้องจัดหาสัมภาระในส่วนสำคัญนอกจากเครื่องมือ
8. มาตรา 40(8) เงินได้จากธุรกิจ การพาณิชย์ เกษตร อุตสาหกรรม ขนส่ง หรือกิจการ/การอื่นที่ไม่เข้าประเภทก่อนหน้า ตามเงื่อนไขกฎหมาย

Each detail section shows plain Thai explanation, the requested examples, subtype questions, source/payor alias, annual gross amount, withholding and relevant evidence prompts. Use fictional aliases and evidence status/reference descriptions only; no IDs, bank details or uploads.

Improve hierarchy, legibility, focus states, selection indicators and touch targets throughout the shared shell and affected income/calculator/report screens. Preserve other pages' features. Use semantic design tokens and existing controls, with unframed page sections, restrained blue accents and no government-form imitation. Stack long labels and detail fields on mobile; provide comfortable tablet layouts in both orientations.

## 2. Fact-based helper and distinct subtypes
Add **ไม่แน่ใจว่าเป็นเงินได้มาตราใด?** with guided questions about employment control/payment, independent professional work, substantial materials beyond tools, and business operations/investment/staff/costs. Explain these are facts to review, not a score-based legal ruling. Ambiguous or conflicting answers remain **รอตรวจสอบ**. Offer a recommendation for user confirmation; never silently move a record or classify all freelance work as 40(2).

- 40(1): employment income, benefits, pensions and potentially special lump-sum payments remain distinguishable; unsupported special treatment stays pending.
- 40(3): separate goodwill, copyright, other rights and annuities by their legal origin. Verify their different expense/tax treatments individually.
- 40(4): expose legal subtypes for interest, profit distributions, shareholder bonuses, capital changes, mergers/liquidation, investment transfers and digital-asset income. Ask relevant origin/instrument and treatment facts. Distinguish included, separately taxed/final-tax, exempt and unresolved records. No automatic aggregation or exclusion and no assumed dividend credit.
- 40(5): separate rental/property subtypes, subletting and the two contract-breach cases.
- 40(6): list all six named professions separately, including fine arts; verify rates independently.
- 40(7): distinguish substantial materials from tools/only labour without automatically sending labour-only work to 40(2).
- 40(8): preserve business subtypes; enable an expense method only where the exact activity and selected-year rule are supported.

## 3. Verification gate and summaries
Review the actual linked 2568 annual PDFs before changing/enabling numeric rules. Audit all rules reached by the chosen income/deductions: expense methods, shared caps, progressive brackets, alternative calculation, withholding, allowances and deduction eligibility.

Specific verification queue:
- 40(3) rights versus annuity expenses and their separate cap; 40(4) exemptions/final-tax elections, dividend gross-up/credits, grouped elections and special investment/digital-asset treatments.
- 40(5) subletting/contract breaches; 40(6) medical versus fine-arts rates (the existing catalog groups them together, while the older clarification distinguishes medical from other professions—resolve against selected-year instructions before enabling).
- 40(7) materials criterion; 40(8) exact eligible flat-rate activities, actual-cost evidence and loss handling.
- Combined 40(1)/(2) cap, alternative-tax conditions, withholding eligibility and special employment payments.
- Every selected deduction's limits AND conditions, including family income-period wording, shared family claims, insurance/retirement caps, combined SSF/RMF handling, donations, social security and currently pending items.

A verified numerical limit alone must not authorize an unreviewed eligibility rule. Pending deductions stay visible but are not counted. Unresolved income/tax treatment or an unreviewed required rule blocks the complete tax estimate and pay/refund figure rather than producing a misleading partial total. Preserve entered gross figures and show specific pending reasons. Never display a blocked estimate as zero tax due.

Use the same legal labels in income, expenses, calculator and reports. Show per-category included amounts and separately listed excluded/pending records. Explain PND.91 for qualifying 40(1)-only income, PND.90 as the general annual form, and potential PND.94 obligations for qualifying January–June 40(5)–40(8) income. Distinguish guidance from a determination of filing obligation; annual totals alone cannot determine half-year liability.

Keep the visible prototype warning and “not an official tax return” notice. AI only explains deterministic results; it does not classify conclusively, calculate tax or change rules.

## Technical details and affected files
- `src/lib/tax-rules.ts`: canonical legal labels, subtype/question catalog, resolution and rule dependencies/verification.
- `src/lib/tax-sources.ts`: separate legal/content sources from tax-year numerical rule references.
- `src/lib/tax-data.tsx`: additive optional fields/default normalization only. Keep version 1, storage key, category/source IDs, existing salary/bonus fields and cloud JSON format unchanged.
- New `src/lib/income.ts`: browser-safe normalization and classification helpers; preserve legacy records and mark coarse answers for review, without discarding amounts or guessing subtypes.
- New focused `src/components/TaxIncome.tsx`: typed selector, helper and source editor; integrate with `src/components/TaxApp.tsx` without rewriting unrelated modules.
- `src/lib/tax.ts`: verified dependency gating, multiple 40(1) source accounting and per-category results. Keep the legacy salary/bonus block as an explicit existing record; additional employers are additional records, never copied or double-counted.
- `src/lib/deductions.ts`: only corrections/gating supported by the reviewed instructions.
- `src/lib/tax-report.ts`, `src/components/TaxReports.tsx`: current-data inclusion ledger, shared blocked state, form guidance and evidence prompts.
- `src/components/tax-app.css`, `src/styles.css`: token-based presentation and responsive refinements.
- `src/routes/income.tsx` and content-route metadata: update income title/description; retain unique page metadata and add missing social metadata types/cards without changing paths.
- Tests: add `src/test/income.test.ts`; update affected tax, calculator, deduction, source, report and routing tests. Update `AGENTS.md` and `roadmap.md` with this work after approval.

No new packages, database migrations, storage architecture changes, auth changes or AI-provider changes are planned. Do not widen live chat source coverage automatically merely because new content references are registered.

## Validation and delivery
- Test backward-compatible loading of legacy/demo/empty records, existing annual salary plus multiple employers, multiple categories, reclassification without data loss and no double counting.
- Test ambiguous service facts, distinct 40(3)/40(4) subtypes, valid/invalid separate-tax choices, excluded withholding and rule/year gates; pending deductions cannot change final totals.
- Use expected tax values calculated independently from reviewed guidance, never generated by the function under test. Document unresolved legal cases rather than fabricate expected values.
- Run relevant existing/new tests, then check the preview's build-error report; do not claim unrun tests passed.
- Exercise input → deduction → calculator → report with fictional data, edit values, refresh and verify consistency. Check guest persistence and cloud save/readback with a test account where available, without touching the user's records.
- Verify desktop, iPad portrait/landscape and 375px mobile: all eight labels readable, no overflow/overlap, keyboard access, working Back/Next and detail controls.

Deliver a concise changed-files list, actual tests performed, verified rules/source references and remaining pending treatments. Tax/legal expert review remains necessary before production use.
