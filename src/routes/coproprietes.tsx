import { createFileRoute, Link } from "@tanstack/react-router";
import { CoproSection } from "@/components/copro-section";
import { CoproPricing } from "@/components/copro-pricing";

const URL = "https://diagveritas.fr/coproprietes";
const TITLE = "Diagnostics copropriété Île-de-France : PPPT, DTG, DPE collectif";
const DESC =
  "PPPT, DTG et DPE collectif pour syndics professionnels, syndics bénévoles et copropriétaires à Paris, en Seine-Saint-Denis et en Île-de-France. Devis gratuit.";

export const Route = createFileRoute("/coproprietes")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: CoproprietesPage,
});

function CoproprietesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
      <CoproSection source="coproprietes" headingLevel="h1" />
      <div className="mx-auto mt-20 max-w-5xl">
        <CoproPricing source="coproprietes" />
      </div>
      <div className="mt-16 text-center text-xs uppercase tracking-widest">
        <Link to="/interventions-copropriete" className="text-gold hover:opacity-80">
          Nos interventions en copropriété →
        </Link>
      </div>
    </div>
  );
}
