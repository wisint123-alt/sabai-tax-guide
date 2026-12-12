# Sabai Tax Guide — visual-only redesign

## Scope
Apply the uploaded **Cute Minimal – Soft, Friendly & Modern** brief to the existing website. This replaces the earlier proposed classification/data-model/tax-rule changes for this task. Those changes will not be implemented.

Change how the website looks, not how it works. Preserve all existing content, fields, meanings, calculations, conditions, interactions and saved data. No new features, packages, integrations or database changes.

## Inspection findings
- Eight main pages share `src/components/TaxApp.tsx` and `src/components/tax-app.css`: home, income, deductions, calculator, expenses, chat, reports and settings.
- Reports use `src/components/TaxReports.tsx`; sign-in and password-reset pages also import the shared stylesheet.
- `src/styles.css` defines semantic theme tokens, but the dashboard stylesheet currently uses its own hardcoded blue colors, small text and gradients. Both must be coordinated for a consistent redesign.
- Noto Sans Thai is already loaded through the root page head; keep it without installing a font package.
- Existing responsive rules use desktop, 1100px, 800px and 480px breakpoints. Improve these layouts for long Thai labels and tablet widths rather than replacing the navigation system.
- Income selections, family questionnaires, calculation steps, AI explanations, chat states, checklist tracking and account controls already have working handlers/data bindings in the source. These must remain unchanged; runtime behavior will be checked before and after the redesign.

## 1. Establish the requested visual theme
Define the supplied colors as semantic tokens in `src/styles.css` and reuse them throughout the dashboard stylesheet:

| Role | Requested color |
| --- | --- |
| Main background | Warm cream `#F8F6F0` |
| Main accent | Soft sage `#A8C5B5` |
| Secondary accent | Pale green `#DDE9DC` |
| Soft highlight | Lavender `#E9DDF2` |
| Small decorative accent | Soft rose `#D9AFA8` |
| Main text | `#35413C` |
| Secondary tone | `#858D87` |
| Input surfaces | White `#FFFFFF` |
| Borders | `#E8EAE5` |

Use cream as the backdrop, white for inputs, sage/pale green for actions and selected states, and lavender/rose sparingly. Avoid strong gradients, dark backgrounds and heavy shadows. Use subtle borders, restrained rounded corners and gentle focus/hover states. Keep warning/error states unmistakable.

**Accessibility:** use dark main text on pastel buttons, not white text on sage. Check contrast; where the supplied secondary tone is too light for essential small text, use a darker semantic text token while retaining the requested tone for nonessential visual accents. Do not shrink text to make it fit.

## 2. Restyle every existing page
- **Shared navigation:** soft neutral sidebar/top bar, clear sage active state, readable labels, accessible focus and comfortable touch targets. Keep every destination and mobile-menu action.
- **Home:** preserve headings, primary action, user-type choices and feature links. Make the existing introduction calmer, open and welcoming; simplify decorative robot treatment instead of adding new media or features.
- **Income:** preserve all eight Section 40 options, source forms, annual amounts, follow-up questions and multi-selection behavior. Improve spacing, label wrapping, selection indicators and grouping without changing classification wording or decisions.
- **Deductions:** preserve selections, amounts, child/parent forms, answer choices, eligibility states and totals. Improve category headings, repeated-item layouts and distinction between selected, pending and ineligible states.
- **Calculator:** preserve all three calculation steps, output values, notices, blocked states and AI explanation actions. Emphasize totals with pale surfaces and readable, aligned financial figures.
- **Expenses:** restyle existing rows and total only; do not change the data displayed or add accounting features.
- **Chat:** soften existing message bubbles, suggestions, composer and source references. Preserve sending, limits, history, live/demo fallback, loading and error behavior.
- **Reports/documents:** keep every report line, status, checklist item, checkbox action and print control. Improve totals, line wrapping and print readability without changing the report logic.
- **Settings/accounts:** retain all settings, confirmation dialogs, sample/reset controls, sign-out and account-data actions. Apply the same theme to sign-in, registration, recovery and password-reset states; keep provider branding recognizable.

## 3. Responsive and accessible presentation
Verify desktop, iPad portrait/landscape and mobile layouts. Adjust grid tracks, content widths, stacking and wrapping so long Thai text and large figures stay readable.

- No horizontal page overflow, overlapping text or inaccessible controls.
- Stack forms and summary layouts where needed without hiding any fields.
- Keep the current mobile navigation and all Back/Next actions.
- Make checklist rows, calculation rows and account controls fit small screens.
- Use stable control dimensions and visible keyboard focus; respect reduced-motion preferences.
- Preserve print content and existing print behavior.

## Technical boundaries and affected files
### Primary edits
- `src/styles.css`: semantic palette, typography and shared theme roles.
- `src/components/tax-app.css`: complete presentation refresh across main pages and account pages.

### Presentation-only edits, only if CSS cannot achieve the layout
- `src/components/TaxApp.tsx`
- `src/components/TaxReports.tsx`
- `src/routes/auth.tsx`
- `src/routes/reset-password.tsx`

Limit these edits to class names and noninteractive layout wrappers. Preserve props, state, conditional rendering, event handlers, callbacks, input attributes, data bindings, field labels and button actions. Do not replace working components with mockups or introduce duplicate components.

Inspect content-route metadata before finishing; retain unique app-specific titles/descriptions and complete missing social metadata only. No route changes or `index.html` edits.

### Must remain untouched
- `src/lib/tax.ts`, `src/lib/tax-rules.ts`, `src/lib/deductions.ts`.
- `src/lib/tax-data.tsx`, `src/lib/tax-report.ts`, classification/source catalogs and other domain logic.
- AI/server functions, auth logic, cloud clients, storage keys/formats, database schemas, APIs, year configurations and integrations.
- Existing tax tests and their expected numeric results: do not change expectations to conceal a regression.

After approval, record the visual-only task in `roadmap.md` and the presentation boundary in project guidance. No roadmap/source changes are made while this plan awaits approval.

## 4. Before/after validation
1. Capture baseline pages and calculation outputs using fictional test data before editing. Use the same data after redesign.
2. Run existing tax, deduction, calculator, report and routing tests unchanged; compare actual results, not just appearance.
3. Exercise navigation, all eight income selections, multiple sources, guided answers, deduction inputs, calculation/report updates and checklist tracking.
4. Check input focus/retention and refresh persistence without clearing the user's existing saved data. Use isolated browser contexts and a test account for account save/readback checks where available.
5. Verify chat sends and AI explanations retain their existing behavior; report service-related limitations rather than changing their logic.
6. Check sign-in form modes, account/settings controls and password-reset presentation without deleting the user's records or resetting their credentials.
7. Capture and inspect desktop, iPad portrait/landscape and mobile screenshots; check overflow, long labels, focus states, contrast and print layout.
8. Review the preview's build-error report and fresh browser errors. Report only checks actually performed.

## Deliverable and exclusions
Deliver a consistent cream-and-sage visual redesign across all existing pages, with a changed-files list, before/after calculation comparisons and actual test results.

No tax corrections, new legal classifications/subtypes, new fields, filing guidance, export features, admin tools or architecture changes are included. If a visual improvement requires a business-logic change, keep the current behavior and report the limitation instead.
