import { createFileRoute, Link } from "@tanstack/react-router";
import { INTERVENTIONS } from "@/lib/interventions-data";

const URL = "https://diagveritas.fr/interventions-copropriete";
const TITLE = "Nos interventions en copropriété | DIAG VERITAS";
const DESC =
  "Exemples réels d'interventions DIAG VERITAS en copropriété : PPPT, DPE collectif, DTG et analyse des parties communes en Île-de-France.";

export const Route = createFileRoute("/interventions-copropriete")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      // Pas d'indexation tant qu'aucune intervention réelle n'est publiée.
      ...(INTERVENTIONS.length === 0 ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: InterventionsPage,
});

function InterventionsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-gold">Références</div>
        <h1 className="font-display text-4xl leading-tight text-foreground sm:text-5xl">Nos interventions en copropriété</h1>
        <p className="mt-5 text-muted-foreground">
          PPPT en petite copropriété, DPE collectif, DTG avant mise en copropriété, analyse des parties
          communes, identification des travaux prioritaires.
        </p>
      </div>
      {INTERVENTIONS.length === 0 ? (
        <div className="mx-auto mt-14 max-w-2xl rounded-sm border border-gold/20 bg-card p-10 text-center">
          <p className="text-muted-foreground">
            Nos premiers retours d'intervention seront publiés ici prochainement, avec l'accord des
            copropriétés concernées et des photographies anonymisées.
          </p>
          <Link to="/coproprietes" className="mt-6 inline-block text-xs uppercase tracking-widest text-gold hover:opacity-80">
            Découvrir nos prestations copropriété →
          </Link>
        </div>
      ) : (
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {INTERVENTIONS.map((i) => (
            <article key={i.id} className="overflow-hidden rounded-sm border border-gold/20 bg-card">
              {i.photos[0] && (
                <img src={i.photos[0].url} alt={i.photos[0].alt} loading="lazy" className="h-56 w-full object-cover" />
              )}
              <div className="p-7">
                <div className="text-xs uppercase tracking-widest text-gold">
                  {i.service} · {i.city} · {i.lots} lots
                </div>
                <h2 className="mt-3 font-display text-xl text-foreground">{i.title}</h2>
                <p className="mt-3 text-sm text-muted-foreground">{i.building}</p>
                <p className="mt-3 text-sm text-foreground/90">{i.summary}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
