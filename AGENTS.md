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

## Project rules
- Copropriété pages (PPPT, DTG, DPE immeuble) render long-form content from `src/lib/copro-content.ts` inside the shared `/diagnostics/$slug` route — keeps URLs unchanged while giving these pages unique content.
- `/interventions-copropriete` lists only entries in `src/lib/interventions-data.ts` and stays noindex while empty — real client references only, never invented.
- Quote form (`/devis`) sends via Web3Forms from the browser AND saves a copy in `quote_requests` (anon insert-only); success shown if either works — no lead is lost when the email service fails.
- Quote-form diagnostic recommendations are a pure function in `src/lib/devis-recommendations.ts`, covered by `src/test/` (run `bunx vitest run`) — regulatory rules stay testable and out of the JSX.
- Termite decree zone on `/devis` is looked up live in the browser (`src/lib/termites-zone.ts`: Géoplateforme geocoder → Cerema `commune_termite` layer); any failure or ambiguity returns "unknown" — no hardcoded commune list, and the quote request is never blocked.
