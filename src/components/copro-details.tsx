import { Link } from "@tanstack/react-router";
import { Check, Phone } from "lucide-react";
import { CONTACT } from "@/lib/diagnostics-data";
import { COPRO_LABELS, COPRO_SLUGS, type CoproPage } from "@/lib/copro-content";
import { trackCall, trackQuoteCta } from "@/lib/track";
import { CoproPricing } from "@/components/copro-pricing";

const btn =
  "inline-flex items-center justify-center gap-2 rounded-sm px-6 py-4 text-sm font-semibold uppercase tracking-widest";

export function CoproCtas({ page }: { page: CoproPage }) {
  const label = COPRO_LABELS[page.slug];
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <Link
        to="/devis"
        search={{ diagnostics: page.slug }}
        onClick={() => trackQuoteCta(`copro:${page.slug}`)}
        className={`${btn} bg-gold text-primary-foreground hover:opacity-90`}
      >
        Demander un devis {label}
      </Link>
      {page.combo && (
        <Link
          to="/devis"
          search={{ diagnostics: "pppt,dpe-immeuble" }}
          onClick={() => trackQuoteCta(`copro:${page.slug}:combo`)}
          className={`${btn} border border-gold/50 text-gold hover:bg-gold/10`}
        >
          Devis pack PPPT + DPE collectif
        </Link>
      )}
      <Link to="/contact" className={`${btn} border border-gold/30 text-foreground hover:border-gold/60`}>
        Nous contacter pour votre copropriété
      </Link>
    </div>
  );
}

export function CoproDetails({ page }: { page: CoproPage }) {
  return (
    <div className="mt-16 space-y-14">
      {page.sections.map((s) => (
        <section key={s.h2}>
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">{s.h2}</h2>
          {s.paragraphs?.map((p) => (
            <p key={p} className="mt-4 leading-relaxed text-muted-foreground">{p}</p>
          ))}
          {s.bullets && (
            <ul className="mt-5 space-y-3">
              {s.bullets.map((b) => (
                <li key={b} className="flex gap-3 text-foreground/90">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-gold" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
          {s.subsections && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {s.subsections.map((sub) => (
                <div key={sub.h3} className="rounded-sm border border-gold/20 bg-card p-6">
                  <h3 className="font-display text-lg text-gold">{sub.h3}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{sub.text}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}

      {page.inspected && (
        <section>
          <h2 className="font-display text-2xl text-foreground sm:text-3xl">{page.inspected.title}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {page.inspected.items.map((i) => (
              <li key={i} className="flex items-center gap-3 rounded-sm border border-gold/15 bg-card px-4 py-3 text-foreground/90">
                <Check className="h-4 w-4 shrink-0 text-gold" /> {i}
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-sm border-l-2 border-gold/60 bg-card/60 p-4 text-sm text-muted-foreground">
            {page.inspected.disclaimer}
          </p>
        </section>
      )}

      {page.combo && <CoproPricing source={`copro:${page.slug}`} />}

      {page.combo && (
        <section className="rounded-sm border border-gold/40 bg-gradient-to-br from-card to-background p-8 sm:p-10">
          <div className="text-xs uppercase tracking-[0.25em] text-gold">Offre combinée</div>
          <h2 className="mt-3 font-display text-2xl text-foreground sm:text-3xl">PPPT + DPE collectif</h2>
          <p className="mt-4 text-muted-foreground">
            Le PPPT s'appuie sur un diagnostic de performance énergétique de l'immeuble. Réaliser les deux
            missions ensemble permet de mutualiser la visite, l'analyse documentaire et les relevés, et
            d'optimiser le coût global pour la copropriété : jusqu'à 690 € d'économie par rapport aux deux
            prestations commandées séparément.
          </p>
        </section>
      )}

      <section className="rounded-sm border border-gold/30 bg-card p-8 sm:p-10">
        <h2 className="font-display text-2xl text-foreground sm:text-3xl">Un projet pour votre copropriété ?</h2>
        <p className="mt-3 text-muted-foreground">Devis gratuit et personnalisé pour syndics professionnels, syndics bénévoles et conseils syndicaux.</p>
        <div className="mt-6"><CoproCtas page={page} /></div>
        <a
          href={`tel:${CONTACT.phoneRaw}`}
          onClick={() => trackCall(`copro:${page.slug}`)}
          className="mt-5 inline-flex items-center gap-2 text-sm text-gold hover:opacity-80"
        >
          <Phone className="h-4 w-4" /> {CONTACT.phone}
        </a>
      </section>

      <nav aria-label="Prestations copropriété">
        <h2 className="font-display text-xl text-foreground">Nos autres prestations copropriété</h2>
        <ul className="mt-4 flex flex-wrap gap-3">
          {COPRO_SLUGS.filter((s) => s !== page.slug).map((s) => (
            <li key={s}>
              <Link
                to="/diagnostics/$slug"
                params={{ slug: s }}
                className="inline-block rounded-full border border-gold/40 px-4 py-2 text-xs uppercase tracking-widest text-gold hover:bg-gold/10"
              >
                {COPRO_LABELS[s]} →
              </Link>
            </li>
          ))}
          <li>
            <Link to="/interventions-copropriete" className="inline-block rounded-full border border-gold/40 px-4 py-2 text-xs uppercase tracking-widest text-gold hover:bg-gold/10">
              Nos interventions en copropriété →
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
