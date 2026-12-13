# Roadmap
- [x] Build Thai demo tax assistant UI, routes, validation, browser storage
- [x] Tax rules file, data model, deterministic engine + tests (part 1)
- [x] Calculator steps + AI explanations (explain only)
- [x] AI Tax Chat live via AI Gateway with reviewed sources + demo fallback
- [x] Deductions: question-based, per-child, counted/pending/ineligible summary, disability (never counted until verified)
- [x] Reports from current data, conditional checklist, honest printing
- [ ] Parts 7A-7D: waiting for reference screenshots from user

## Complete Product Development doc (modules 1-8)
- [x] 1 Income 40(1)-40(8), multiple sources, withholding, expenses
- [~] 2 Deductions: spouse/parents/insurance still partly typed amounts; duplicate-prevention check needed
- [~] 3 Engine: tax credits beyond withholding not supported; expected values need qualified reviewer
- [x] 4 AI assistant (sources cover 2568 only)
- [x] 5 Document checklist with tracking
- [ ] 6 Export: PDF/Excel not implemented (print only)
- [x] 7 Accounts: optional sign-in (email, Google, Lovable), cloud sync, sign-out, delete account data
- [ ] 8 Admin rule management (reviewer, change history): needs accounts — blocked
- [ ] Human review of tax rules, security (OWASP ASVS), PDPA before production — outside agent control

## Approved visual-only redesign
- [x] Apply cream/sage theme across existing pages without behavior changes
- [x] Verify all routes and mobile navigation; no browser errors or horizontal overflow at 375×800, 553×715, 768×1024, 1024×768, and 1280×1800; report data loads consistently; print view retains report content
