<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- AI (Lovable AI Gateway) may only reword numbers already computed by src/lib/tax.ts; it never calculates tax. Why: tax results must stay deterministic and testable.
- Reports derive their view from current TaxData and the calculator's computeSummary result; checklist checkmarks are scoped to the related facts and tax year. Why: prevent stale amounts and stale evidence confirmations without a second tax engine.

- Visual redesigns change theme tokens and presentation only; preserve domain modules, handlers, bindings and storage formats so appearance cannot change tax behavior.
