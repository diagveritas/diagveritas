import { Link } from "@tanstack/react-router";
import { ArrowRight, Layers } from "lucide-react";
import {
  COPRO_FROM,
  COPRO_MAX_SAVING,
  COPRO_PRICE_DISCLAIMER,
  COPRO_PRICE_GRID,
  COPRO_PRICE_TAX,
  COPRO_QUOTE_ONLY_LOTS,
  formatEuro,
  packSaving,
} from "@/lib/copro-pricing";
import { trackQuoteCta } from "@/lib/track";

const cta =
  "inline-flex items-center justify-center gap-2 rounded-sm px-6 py-4 text-sm font-semibold uppercase tracking-widest";

/** Grille tarifaire DPE collectif / PPPT / pack, avec mise en avant du pack. */
export function CoproPricing({ source }: { source: string }) {
  return (
    <section aria-labelledby="tarifs-copropriete" className="scroll-mt-24" id="tarifs">
      <div className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Tarifs copropriété</div>
      <h2 id="tarifs-copropriete" className="mt-3 font-display text-2xl text-foreground sm:text-3xl">
        DPE collectif, PPPT et pack copropriété
      </h2>
      <p className="mt-3 text-muted-foreground">
        Prix {COPRO_PRICE_TAX ? `${COPRO_PRICE_TAX} ` : ""}selon le nombre de lots principaux de votre copropriété.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          { label: "DPE collectif", price: COPRO_FROM.dpe },
          { label: "PPPT", price: COPRO_FROM.pppt },
        ].map((t) => (
          <div key={t.label} className="rounded-sm border border-gold/20 bg-card p-6">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">{t.label}</div>
            <div className="mt-3 text-sm text-muted-foreground">à partir de</div>
            <div className="font-display text-4xl text-foreground">{formatEuro(t.price)}</div>
          </div>
        ))}
        <div className="relative rounded-sm border border-gold bg-gradient-to-br from-card to-background p-6 shadow-[var(--shadow-gold)]">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-gold">
            <Layers className="h-4 w-4" /> Pack copropriété
          </div>
          <div className="mt-3 text-sm text-muted-foreground">DPE collectif + PPPT, à partir de</div>
          <div className="font-display text-4xl text-gold">{formatEuro(COPRO_FROM.pack)}</div>
          <div className="mt-4 inline-block rounded-full bg-gold px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary-foreground">
            Jusqu'à {formatEuro(COPRO_MAX_SAVING)} d'économie
          </div>
        </div>
      </div>

      {/* Ordinateur et tablette : tableau */}
      <div className="mt-8 hidden overflow-hidden rounded-sm border border-gold/20 sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            Tarifs DPE collectif, PPPT et pack DPE collectif + PPPT selon le nombre de lots principaux
          </caption>
          <thead className="bg-card text-xs uppercase tracking-widest text-muted-foreground">
            <tr>
              <th scope="col" className="px-5 py-4">Lots principaux</th>
              <th scope="col" className="px-5 py-4">DPE collectif</th>
              <th scope="col" className="px-5 py-4">PPPT</th>
              <th scope="col" className="bg-gold/10 px-5 py-4 text-gold">Pack DPE + PPPT</th>
              <th scope="col" className="px-5 py-4 text-gold">Économie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold/10">
            {COPRO_PRICE_GRID.map((r) => (
              <tr key={r.lots} className="bg-background/60">
                <th scope="row" className="px-5 py-4 font-medium text-foreground">{r.lots} lots</th>
                <td className="px-5 py-4 text-foreground/90">{formatEuro(r.dpe)}</td>
                <td className="px-5 py-4 text-foreground/90">{formatEuro(r.pppt)}</td>
                <td className="bg-gold/10 px-5 py-4 text-base font-semibold text-gold">{formatEuro(r.pack)}</td>
                <td className="px-5 py-4 font-semibold text-gold">− {formatEuro(packSaving(r))}</td>
              </tr>
            ))}
            <tr className="bg-background/60">
              <th scope="row" className="px-5 py-4 font-medium text-foreground">{COPRO_QUOTE_ONLY_LOTS} lots</th>
              <td className="px-5 py-4 text-muted-foreground">Sur devis</td>
              <td className="px-5 py-4 text-muted-foreground">Sur devis</td>
              <td className="bg-gold/10 px-5 py-4 text-gold">Sur devis</td>
              <td className="px-5 py-4 text-muted-foreground">—</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Smartphone : une carte par tranche */}
      <ul className="mt-8 space-y-3 sm:hidden">
        {COPRO_PRICE_GRID.map((r) => (
          <li key={r.lots} className="rounded-sm border border-gold/20 bg-card p-5">
            <div className="font-display text-lg text-foreground">{r.lots} lots principaux</div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">DPE collectif</dt>
                <dd className="text-foreground">{formatEuro(r.dpe)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">PPPT</dt>
                <dd className="text-foreground">{formatEuro(r.pppt)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-gold/20 pt-3">
                <dt className="font-semibold text-gold">Pack DPE + PPPT</dt>
                <dd className="text-lg font-semibold text-gold">{formatEuro(r.pack)}</dd>
              </div>
            </dl>
            <div className="mt-3 inline-block rounded-full border border-gold/50 px-3 py-1 text-xs font-semibold text-gold">
              {formatEuro(packSaving(r))} d'économie
            </div>
          </li>
        ))}
        <li className="rounded-sm border border-gold/20 bg-card p-5">
          <div className="font-display text-lg text-foreground">{COPRO_QUOTE_ONLY_LOTS} lots principaux</div>
          <p className="mt-2 text-sm text-muted-foreground">DPE collectif, PPPT et pack : sur devis.</p>
        </li>
      </ul>

      <p className="mt-5 rounded-sm border-l-2 border-gold/60 bg-card/60 p-4 text-sm text-muted-foreground">
        L'économie est calculée par rapport aux deux prestations commandées séparément. {COPRO_PRICE_DISCLAIMER}
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/devis"
          search={{ diagnostics: "pppt,dpe-immeuble" }}
          onClick={() => trackQuoteCta(`${source}:tarifs-pack`)}
          className={`${cta} bg-gold text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-90`}
        >
          Demander un devis gratuit <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
