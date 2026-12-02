import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Send, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { CONTACT, DIAGNOSTICS } from "@/lib/diagnostics-data";
import { CONSTRUCTION_PERIODS, COPRO_SLUGS } from "@/lib/copro-content";
import { track } from "@/lib/track";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/devis")({
  validateSearch: z.object({ diagnostics: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Devis diagnostic immobilier gratuit | DIAG VERITAS" },
      {
        name: "description",
        content:
          "Recevez votre devis diagnostic immobilier gratuit sous 24 h : DPE, amiante, plomb, électricité, gaz, ERP en Île-de-France et dans l'Oise.",
      },
      { property: "og:title", content: "Demande de devis — DIAG VERITAS" },
      {
        property: "og:description",
        content: "Devis gratuit et réponse en moins de 24h.",
      },
      { property: "og:url", content: "https://diagveritas.fr/devis" },
    ],
    links: [{ rel: "canonical", href: "https://diagveritas.fr/devis" }],
  }),
  component: DevisPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Nom requis").max(100),
  email: z.string().trim().email("Email invalide").max(255),
  phone: z.string().trim().min(6, "Téléphone invalide").max(30),
  propertyType: z.string().min(1, "Type de bien requis"),
  surface: z.string().max(20).optional(),
  address: z.string().trim().min(5, "Adresse requise").max(255),
  constructionPeriod: z.enum(CONSTRUCTION_PERIODS, {
    errorMap: () => ({ message: "Année de construction requise" }),
  }),
  constructionYear: z
    .string()
    .trim()
    .regex(/^(1[5-9]\d\d|20\d\d)?$/, "Année invalide (ex. 1972)")
    .optional(),
  diagnostics: z.array(z.string()).min(1, "Sélectionnez au moins un diagnostic"),
  message: z.string().max(1000).optional(),
});

function DevisPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const search = Route.useSearch();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [propertyType, setPropertyType] = useState("");
  const [heatingMode, setHeatingMode] = useState("");

  useEffect(() => {
    const slugs = (search.diagnostics ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const names = DIAGNOSTICS.filter((d) => slugs.includes(d.slug)).map((d) => label(d.slug));
    if (slugs.includes(TERTIAIRE_SLUG)) names.push(TERTIAIRE);
    setSelected(new Set(names));
  }, [search.diagnostics]);

  const coproNames = COPRO_SLUGS.map((x) => label(x));
  const showCopro = coproNames.some((n) => selected.has(n));
  const comboNames = [label("pppt"), label("dpe-immeuble")];
  const comboChecked = comboNames.every((n) => selected.has(n));
  const isApartment = propertyType === "Appartement";
  const showHeatingShares = heatingMode === "Collectif" || heatingMode === "Mixte";
  const showLotShares = isApartment || showHeatingShares;
  const showLotsOnly = propertyType === "Immeuble" && !showCopro;

  function toggle(name: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(name);
      else next.delete(name);
      return next;
    });
  }
  function toggleCombo(on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      comboNames.forEach((n) => (on ? next.add(n) : next.delete(n)));
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    // Honeypot: if filled, silently drop (bot).
    if ((fd.get("_honey") as string)?.trim()) {
      setSent(true);
      return;
    }
    const data = {
      name: (fd.get("name") || "") as string,
      email: (fd.get("email") || "") as string,
      phone: (fd.get("phone") || "") as string,
      propertyType: (fd.get("propertyType") || "") as string,
      surface: (fd.get("surface") || "") as string,
      constructionPeriod: (fd.get("constructionPeriod") || "") as string,
      constructionYear: (fd.get("constructionYear") || "") as string,
      address: (fd.get("address") || "") as string,
      diagnostics: fd.getAll("diagnostics") as string[],
      message: (fd.get("message") || "") as string,
    };
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        errs[i.path[0] as string] = i.message;
      });
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors({});
    const d = parsed.data;
    setSubmitError(null);
    setLoading(true);
    try {
      const fields: Record<string, string> = {
          Nom: d.name,
          Email: d.email,
          Téléphone: d.phone,
          "Type de bien": d.propertyType,
          "Surface (m²)": d.surface || "non précisée",
          "Adresse du bien": d.address,
          "Année de construction": d.constructionYear
            ? `${d.constructionPeriod} (année exacte : ${d.constructionYear})`
            : d.constructionPeriod,
          "Diagnostics demandés": d.diagnostics.join(", "),
          ...(comboChecked ? { "Offre": "PPPT + DPE collectif" } : {}),
          ...(showCopro
            ? {
                "Copro — lots principaux": (fd.get("coproLots") as string) || "non précisé",
                "Copro — bâtiments": (fd.get("coproBuildings") as string) || "non précisé",
                "Copro — étages": (fd.get("coproFloors") as string) || "non précisé",
                "Copro — chauffage": (fd.get("coproHeating") as string) || "non précisé",
                "Copro — syndic": (fd.get("coproSyndic") as string) || "non précisé",
              }
            : {}),
          "Mode de chauffage": (fd.get("heatingMode") as string) || "non précisé",
          "Type de chauffage": (fd.get("heatingType") as string) || "non précisé",
          ...(showLotShares ? { "Tantièmes du lot (copropriété)": shares(fd, "lotShares") } : {}),
          "Eau chaude sanitaire": (fd.get("hotWaterMode") as string) || "non précisé",
          ...(isApartment
            ? { "Numéro de lot de copropriété": (fd.get("lotNumber") as string) || "non précisé" }
            : {}),
          ...(showLotsOnly
            ? { "Nombre de lots principaux": (fd.get("coproLots") as string) || "non précisé" }
            : {}),
          Message: d.message || "(aucun)",
      };
      let emailOk = false;
      try {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
          access_key: "a8207abe-c423-4c40-b3dd-121dffb41bdd",
          subject: `Nouvelle demande de devis — ${d.name}`,
          from_name: "DIAG VERITAS — Demande de devis",
          replyto: d.email,
            ...fields,
          }),
        });
        const json = await res.json().catch(() => ({}));
        emailOk = res.ok && !!json?.success;
        if (!emailOk) console.error("[devis] Web3Forms", res.status, json?.message);
      } catch (err) {
        console.error("[devis] Web3Forms network error", err);
      }
      const { error: dbError } = await supabase.from("quote_requests").insert({
        name: d.name, email: d.email, phone: d.phone, property_type: d.propertyType,
        address: d.address, diagnostics: d.diagnostics.join(", "), email_sent: emailOk, details: fields,
      });
      if (dbError) console.error("[devis] save failed", dbError.message);
      if (!emailOk && dbError) throw new Error("send_failed");
      setSent(true);
      track("quote_submit", { diagnostics: d.diagnostics.length, propertyType: d.propertyType, copro: showCopro });
    } catch {
      setSubmitError(
        "L'envoi a échoué. Merci de réessayer dans un instant ou de nous appeler au " +
          CONTACT.phone +
          ".",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="border-b border-gold/15 bg-card/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Devis gratuit"
            title="Demande de devis"
            description="Complétez le formulaire ci-dessous, nous vous transmettons votre devis personnalisé sous 24h."
          />
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        {sent ? (
          <div className="rounded-sm border border-gold/40 bg-card p-12 text-center">
            <ShieldCheck className="mx-auto h-12 w-12 text-gold" />
            <h2 className="mt-6 font-display text-2xl text-foreground">
              Votre demande a bien été envoyée.
            </h2>
            <p className="mt-3 text-muted-foreground">
              DIAG VERITAS vous recontactera rapidement.
            </p>
          </div>
        ) : (
          <form
            onSubmit={onSubmit}
            className="space-y-8 rounded-sm border border-gold/20 bg-card p-6 sm:p-10"
            noValidate
          >
            {submitError && (
              <div className="flex items-start gap-3 rounded-sm border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <div className="flex-1">
                  <div>{submitError}</div>
                  <button
                    type="button"
                    onClick={() => setSubmitError(null)}
                    className="mt-2 text-xs font-semibold uppercase tracking-widest underline"
                  >
                    Réessayer
                  </button>
                </div>
              </div>
            )}
            {/* Honeypot anti-spam (invisible aux humains) */}
            <input
              type="text"
              name="_honey"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: "absolute", left: "-5000px", opacity: 0 }}
            />
            <div>
              <h3 className="font-display text-lg text-gold">Vos coordonnées</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field label="Nom & prénom" name="name" error={errors.name} />
                <Field label="Téléphone" name="phone" type="tel" error={errors.phone} />
                <Field
                  label="Email"
                  name="email"
                  type="email"
                  error={errors.email}
                  className="sm:col-span-2"
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-lg text-gold">Votre bien</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="devis-propertyType"
                    className="block text-xs uppercase tracking-widest text-gold"
                  >
                    Type de bien
                  </label>
                  <select
                    id="devis-propertyType"
                    name="propertyType"
                    defaultValue=""
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="mt-2 w-full rounded-sm border border-gold/30 bg-background px-4 py-3 text-sm text-foreground focus:border-gold focus:outline-none"
                  >
                    <option value="">Sélectionnez</option>
                    <option>Appartement</option>
                    <option>Maison</option>
                    <option>Local commercial</option>
                    <option>Immeuble</option>
                    <option>Autre</option>
                  </select>
                  {errors.propertyType && (
                    <div className="mt-1 text-xs text-destructive">{errors.propertyType}</div>
                  )}
                </div>
                <div>
                  <label htmlFor="devis-constructionPeriod" className="block text-xs uppercase tracking-widest text-gold">
                    Année de construction du bien *
                  </label>
                  <select
                    id="devis-constructionPeriod"
                    name="constructionPeriod"
                    defaultValue=""
                    required
                    aria-invalid={errors.constructionPeriod ? true : undefined}
                    className={selectCls}
                  >
                    <option value="">Sélectionnez</option>
                    {CONSTRUCTION_PERIODS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  {errors.constructionPeriod && (
                    <div className="mt-1 text-xs text-destructive">{errors.constructionPeriod}</div>
                  )}
                </div>
                <Field label="Année exacte (si connue)" name="constructionYear" error={errors.constructionYear} />
                <Field label="Surface (m²)" name="surface" error={errors.surface} />
                <Field
                  label="Adresse du bien"
                  name="address"
                  error={errors.address}
                  className="sm:col-span-2"
                />
                {isApartment && <Field label="Numéro de lot de copropriété" name="lotNumber" />}
                {showLotsOnly && <Field label="Nombre de lots principaux" name="coproLots" />}
              </div>
            </div>

            <div>
              <h3 className="font-display text-lg text-gold">Chauffage & eau chaude</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Mode de chauffage"
                  name="heatingMode"
                  options={["Individuel", "Collectif", "Mixte", "Aucun chauffage", "Inconnu"]}
                  onChange={setHeatingMode}
                />
                <SelectField
                  label="Type de chauffage"
                  name="heatingType"
                  options={["Électrique", "Gaz", "Fioul", "Pompe à chaleur", "Réseau de chaleur urbain", "Bois / Granulés", "Autre", "Inconnu"]}
                />
                {showLotShares && <Shares label="Tantièmes du lot / copropriété" name="lotShares" />}
                <SelectField
                  label="Production d'eau chaude sanitaire"
                  name="hotWaterMode"
                  options={["Individuelle", "Collective", "Mixte", "Inconnue"]}
                />
              </div>
            </div>

            <div>
              <h3 className="font-display text-lg text-gold">Diagnostics souhaités</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[...DIAGNOSTICS.map((d) => label(d.slug)), TERTIAIRE].map((name) => (
                  <label key={name} className={checkCls}>
                    <input
                      type="checkbox"
                      name="diagnostics"
                      value={name}
                      checked={selected.has(name)}
                      onChange={(e) => toggle(name, e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
                    />
                    <span className="text-foreground/90">{name}</span>
                  </label>
                ))}
                <label className={`${checkCls} border-gold/50 sm:col-span-2`}>
                  <input
                    type="checkbox"
                    checked={comboChecked}
                    onChange={(e) => toggleCombo(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
                  />
                  <span className="text-gold">Offre PPPT + DPE collectif</span>
                </label>
              </div>
              {errors.diagnostics && (
                <div className="mt-2 text-xs text-destructive">{errors.diagnostics}</div>
              )}
            </div>

            {showCopro && (
              <div>
                <h3 className="font-display text-lg text-gold">Votre copropriété</h3>
                <p className="mt-1 text-xs text-muted-foreground">Répondez « Inconnu » si vous n'avez pas l'information.</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Nombre de lots principaux" name="coproLots" />
                  <Field label="Nombre de bâtiments" name="coproBuildings" />
                  <Field label="Nombre d'étages" name="coproFloors" />
                  <SelectField label="Chauffage" name="coproHeating" options={["Collectif", "Individuel", "Mixte", "Inconnu"]} />
                  <SelectField label="Syndic" name="coproSyndic" options={["Professionnel", "Bénévole", "Coopératif", "Inconnu"]} />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="devis-message"
                className="block text-xs uppercase tracking-widest text-gold"
              >
                Message (optionnel)
              </label>
              <textarea
                id="devis-message"
                name="message"
                rows={4}
                placeholder="Précisez vos délais, contraintes, etc."
                className="mt-2 w-full rounded-sm border border-gold/30 bg-background px-4 py-3 text-sm text-foreground focus:border-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-gold px-7 py-4 text-sm font-semibold uppercase tracking-widest text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" /> Envoyer la demande
                </>
              )}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              Vos données ne sont utilisées que pour vous recontacter, jamais transmises.
            </p>
          </form>
        )}
      </section>
    </div>
  );
}

const TERTIAIRE = "Local commercial / Diagnostics tertiaires";
const TERTIAIRE_SLUG = "tertiaire";
const selectCls =
  "mt-2 w-full rounded-sm border border-gold/30 bg-background px-4 py-3 text-sm text-foreground focus:border-gold focus:outline-none";
const checkCls =
  "flex cursor-pointer items-start gap-3 rounded-sm border border-gold/20 bg-background p-4 text-sm transition-colors hover:border-gold/60";

function label(slug: string) {
  const d = DIAGNOSTICS.find((x) => x.slug === slug);
  return d ? d.name.split("—")[0].trim() : slug;
}

function shares(fd: FormData, name: string) {
  if (fd.get(`${name}Unknown`)) return "Ne connaît pas ses tantièmes";
  const a = ((fd.get(`${name}Part`) as string) || "").trim();
  const b = ((fd.get(`${name}Total`) as string) || "").trim();
  return a || b ? `${a || "?"} / ${b || "?"}` : "non précisé";
}

function Shares({ label: text, name }: { label: string; name: string }) {
  const [unknown, setUnknown] = useState(false);
  return (
    <div className="sm:col-span-2">
      <div className="block text-xs uppercase tracking-widest text-gold">{text} (facultatif)</div>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <input
          name={`${name}Part`}
          inputMode="numeric"
          maxLength={10}
          placeholder="125"
          aria-label={`${text} — quote-part`}
          disabled={unknown}
          className={`${selectCls} mt-0 disabled:opacity-40`}
        />
        <span className="text-gold">/</span>
        <input
          name={`${name}Total`}
          inputMode="numeric"
          maxLength={10}
          placeholder="10 000"
          aria-label={`${text} — total`}
          disabled={unknown}
          className={`${selectCls} mt-0 disabled:opacity-40`}
        />
      </div>
      <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-foreground/90">
        <input
          type="checkbox"
          name={`${name}Unknown`}
          checked={unknown}
          onChange={(e) => setUnknown(e.target.checked)}
          className="h-4 w-4 accent-[var(--gold)]"
        />
        Je ne connais pas mes tantièmes
      </label>
    </div>
  );
}

function SelectField({
  label: text,
  name,
  options,
  onChange,
}: {
  label: string;
  name: string;
  options: string[];
  onChange?: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={`devis-${name}`} className="block text-xs uppercase tracking-widest text-gold">
        {text}
      </label>
      <select id={`devis-${name}`} name={name} defaultValue="" onChange={(e) => onChange?.(e.target.value)} className={selectCls}>
        <option value="">Sélectionnez</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  error,
  className,
}: {
  label: string;
  name: string;
  type?: string;
  error?: string;
  className?: string;
}) {
  const id = `devis-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs uppercase tracking-widest text-gold">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="mt-2 w-full rounded-sm border border-gold/30 bg-background px-4 py-3 text-sm text-foreground focus:border-gold focus:outline-none"
      />
      {error && (
        <div id={`${id}-error`} className="mt-1 text-xs text-destructive">
          {error}
        </div>
      )}
    </div>
  );
}