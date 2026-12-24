import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, ClipboardList, Leaf, Layers } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { trackQuoteCta } from "@/lib/track";
import { COPRO_FROM, COPRO_MAX_SAVING, formatEuro } from "@/lib/copro-pricing";

const CARDS = [
  { slug: "pppt", icon: ClipboardList, title: "PPPT", text: "Anticipez les travaux de votre copropriété.", price: `PPPT à partir de ${formatEuro(COPRO_FROM.pppt)}` },
  { slug: "dtg", icon: Building2, title: "DTG", text: "Évaluez l'état technique de votre immeuble.", price: null },
  { slug: "dpe-immeuble", icon: Leaf, title: "DPE collectif", text: "Identifiez la performance énergétique de votre bâtiment.", price: `DPE collectif à partir de ${formatEuro(COPRO_FROM.dpe)}` },
] as const;

export function CoproSection({ source, headingLevel = "h2" }: { source: string; headingLevel?: "h1" | "h2" }) {
  return (
    <div>
      {headingLevel === "h1" ? (
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-gold">Copropriétés</div>
          <h1 className="font-display text-4xl leading-tight text-foreground sm:text-5xl">
            Notre expertise au service des copropriétés
          </h1>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg">{SUBTITLE}</p>
        </div>
      ) : (
        <SectionHeading eyebrow="Copropriétés" title="Notre expertise au service des copropriétés" description={SUBTITLE} />
      )}
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((c) => (
          <Link
            key={c.slug}
            to="/diagnostics/$slug"
            params={{ slug: c.slug }}
            className="group flex flex-col rounded-sm border border-gold/20 bg-card p-7 transition-all hover:border-gold/60 hover:shadow-[var(--shadow-gold)]"
          >
            <c.icon className="h-6 w-6 text-gold" />
            <h3 className="mt-5 font-display text-xl text-foreground">{c.title}</h3>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">{c.text}</p>
            {c.price && <p className="mt-4 text-sm font-medium text-gold">{c.price}</p>}
            <span className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-gold">
              Découvrir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
        <Link
          to="/devis"
          search={{ diagnostics: "pppt,dpe-immeuble" }}
          onClick={() => trackQuoteCta(`${source}:combo`)}
          className="group flex flex-col rounded-sm border border-gold/50 bg-gradient-to-br from-card to-background p-7 transition-all hover:border-gold hover:shadow-[var(--shadow-gold)]"
        >
          <Layers className="h-6 w-6 text-gold" />
          <h3 className="mt-5 font-display text-xl text-foreground">Offre PPPT + DPE collectif</h3>
          <p className="mt-2 flex-1 text-sm text-muted-foreground">Une solution complète pour votre copropriété.</p>
          <p className="mt-4 text-sm font-medium text-gold">Pack copropriété à partir de {formatEuro(COPRO_FROM.pack)}</p>
          <span className="mt-2 inline-block self-start rounded-full bg-gold px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-primary-foreground">
            Jusqu'à {formatEuro(COPRO_MAX_SAVING)} d'économie
          </span>
          <span className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-gold">
            Demander l'offre <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
      <div className="mt-10 text-center">
        <Link
          to="/devis"
          search={{ diagnostics: "pppt" }}
          onClick={() => trackQuoteCta(source)}
          className="inline-flex items-center justify-center gap-2 rounded-sm bg-gold px-8 py-4 text-sm font-semibold uppercase tracking-widest text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-90"
        >
          Demander un devis pour ma copropriété
        </Link>
      </div>
    </div>
  );
}

const SUBTITLE =
  "DIAG VERITAS accompagne les syndics professionnels, les syndics bénévoles et les copropriétaires dans leurs obligations réglementaires et la préservation de leur patrimoine immobilier.";
