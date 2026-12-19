import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";
import {
  Send,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Handshake,
  KeyRound,
  ClipboardList,
  ClipboardCheck,
  Building2,
  Sparkles,
  ChevronDown,
  Bug,
  type LucideIcon,
} from "lucide-react";
import { SectionHeading } from "@/components/section-heading";
import { CONTACT, DIAGNOSTICS } from "@/lib/diagnostics-data";
import { CONSTRUCTION_PERIODS, COPRO_SLUGS } from "@/lib/copro-content";
import {
  recommend,
  AUDIT_KEY,
  TERTIAIRE_KEY,
  UNKNOWN,
  OVER_15,
  UNDER_15,
  NO_GAS,
  type RecoStatus,
} from "@/lib/devis-recommendations";
import {
  lookupTermiteZone,
  termiteLabel,
  TERMITE_VERIFY,
  UNKNOWN_TERMITE,
  type TermiteResult,
} from "@/lib/termites-zone";
import { cn } from "@/lib/utils";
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

const PROJECTS = [
  { value: "Vente", icon: Handshake },
  { value: "Location", icon: KeyRound },
  { value: "Autre prestation", icon: ClipboardList },
] as const;

const schema = z.object({
  project: z.enum(["Vente", "Location", "Autre prestation"], {
    errorMap: () => ({ message: "Indiquez votre projet" }),
  }),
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

const STEPS = ["Votre projet", "Votre bien", "Vos diagnostics", "Vos coordonnées"] as const;
const STEP_FIELDS: string[][] = [
  ["project", "propertyType", "constructionPeriod", "constructionYear", "surface", "address"],
  [],
  ["diagnostics"],
  ["name", "phone", "email", "message"],
];

const YES_NO_UNKNOWN = ["Oui", "Non", UNKNOWN];

const STATUS: Record<RecoStatus, { title: string; badge: string; mail: string }> = {
  required: { title: "Obligatoire selon vos réponses", badge: "Obligatoire", mail: "obligatoire selon les réponses" },
  potential: { title: "Potentiellement obligatoire, à confirmer", badge: "À confirmer", mail: "à confirmer" },
  extra: { title: "Prestation complémentaire", badge: "Complémentaire", mail: "complémentaire" },
};

interface Item {
  key: string;
  name: string;
  icon: LucideIcon;
  short: string;
}

const EMPTY_ANSWERS = {
  project: "",
  propertyType: "",
  constructionPeriod: "",
  constructionYear: "",
  copro: "",
  elec: "",
  gas: "",
  dpeClass: "",
  heatingMode: "",
};

function DevisPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const search = Route.useSearch();
  const [step, setStep] = useState(0);
  const [showExtras, setShowExtras] = useState(false);
  const [showPropertyDetails, setShowPropertyDetails] = useState(false);
  const [a, setA] = useState(EMPTY_ANSWERS);
  // Choix faits à la main par le client : ils priment sur la présélection automatique.
  const [manual, setManual] = useState<Record<string, boolean>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const [address, setAddress] = useState("");
  // Zone termites : vérifiée automatiquement à partir de l'adresse (vente uniquement).
  const [termite, setTermite] = useState<{ loading: boolean; result: TermiteResult | null }>({
    loading: false,
    result: null,
  });
  const isSale = a.project === "Vente";
  const termiteZone = termite.result?.zone ?? "unknown";
  const lastZone = useRef<string | null>(null);

  useEffect(() => {
    const q = address.trim();
    if (!isSale || q.length < 3) {
      setTermite({ loading: false, result: null });
      return;
    }
    const ctrl = new AbortController();
    setTermite({ loading: true, result: null });
    const timer = setTimeout(() => {
      lookupTermiteZone(q, ctrl.signal)
        .then((result) => setTermite({ loading: false, result }))
        .catch(() => {
          if (!ctrl.signal.aborted) setTermite({ loading: false, result: UNKNOWN_TERMITE });
        });
    }, 700);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [address, isSale]);

  // Nouvelle adresse, nouveau résultat : la présélection termites suit de nouveau la vérification.
  useEffect(() => {
    if (!termite.result) return;
    const zone = termite.result.zone;
    if (lastZone.current !== null && lastZone.current !== zone) {
      setManual(({ termites: _dropped, ...rest }) => rest);
    }
    lastZone.current = zone;
  }, [termite.result]);

  const set = (key: keyof typeof EMPTY_ANSWERS) => (value: string) =>
    setA((prev) => ({ ...prev, [key]: value }));

  function selectPropertyType(value: string) {
    setA((prev) => ({
      ...prev,
      propertyType: value,
      ...(value === "Appartement" && prev.propertyType !== "Appartement" && !prev.copro
        ? { copro: "Oui" }
        : {}),
    }));
  }

  useEffect(() => {
    const slugs = (search.diagnostics ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    if (slugs.length === 0) return;
    setManual((prev) => ({ ...prev, ...Object.fromEntries(slugs.map((x) => [x, true])) }));
  }, [search.diagnostics]);

  const recos = useMemo(() => recommend({ ...a, termites: termiteZone }, new Date().getFullYear()), [a, termiteZone]);
  const recoByKey = new Map(recos.map((r) => [r.key, r]));
  const isOn = (key: string) => manual[key] ?? recoByKey.get(key)?.status === "required";
  const groups = (["required", "potential", "extra"] as const).map((status) => ({
    status,
    items: CATALOG.filter((i) => (recoByKey.get(i.key)?.status ?? "extra") === status),
  }));
  const selectedExtraCount = CATALOG.filter(
    (item) => (recoByKey.get(item.key)?.status ?? "extra") === "extra" && isOn(item.key),
  ).length;
  const packKeys = recos.filter((r) => r.status !== "extra").map((r) => r.key);
  const packDone = packKeys.length > 0 && packKeys.every(isOn);

  const { project, propertyType } = a;
  const regulated = project === "Vente" || project === "Location";
  const commercial = propertyType === "Local commercial";
  const showCopro = COPRO_SLUGS.some((x) => isOn(x));
  const comboKeys = ["pppt", "dpe-immeuble"];
  const comboChecked = comboKeys.every(isOn);
  const isApartment = propertyType === "Appartement";
  const showHeatingShares = a.heatingMode === "Collectif" || a.heatingMode === "Mixte";
  const showLotShares = isApartment || showHeatingShares;
  const showLotsOnly = propertyType === "Immeuble" && !showCopro;
  const showElecGas = regulated && !commercial;
  const showTermites = isSale;
  const showDpeClass = project === "Vente" && (propertyType === "Maison" || propertyType === "Immeuble");

  function toggle(keys: string[], on: boolean) {
    setManual((prev) => ({ ...prev, ...Object.fromEntries(keys.map((k) => [k, on])) }));
  }

  function readForm() {
    const fd = new FormData(formRef.current ?? undefined);
    const text = (k: string) => (fd.get(k) || "") as string;
    const parsed = schema.safeParse({
      project: text("project"),
      name: text("name"),
      email: text("email"),
      phone: text("phone"),
      propertyType: text("propertyType"),
      surface: text("surface"),
      constructionPeriod: text("constructionPeriod"),
      constructionYear: text("constructionYear"),
      address: text("address"),
      diagnostics: fd.getAll("diagnostics") as string[],
      message: text("message"),
    });
    const errs: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.issues.forEach((i) => {
        errs[i.path[0] as string] = i.message;
      });
    }
    return { fd, parsed, errs };
  }

  function goTo(next: number) {
    setStep(next);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goNext() {
    const { errs } = readForm();
    const here = Object.fromEntries(
      Object.entries(errs).filter(([k]) => (STEP_FIELDS[step] ?? []).includes(k)),
    );
    setErrors(here);
    if (Object.keys(here).length === 0) goTo(step + 1);
    else formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      goNext();
      return;
    }
    const { fd, parsed, errs } = readForm();
    // Honeypot: if filled, silently drop (bot).
    if ((fd.get("_honey") as string)?.trim()) {
      setSent(true);
      return;
    }
    if (!parsed.success) {
      setErrors(errs);
      const firstBad = STEP_FIELDS.findIndex((f) => f.some((k) => k in errs));
      goTo(firstBad === -1 ? step : firstBad);
      return;
    }
    setErrors({});
    const d = parsed.data;
    const opt = (k: string) => (fd.get(k) as string) || "non précisé";
    setSubmitError(null);
    setLoading(true);
    try {
      const fields: Record<string, string> = {
          Nom: d.name,
          Email: d.email,
          Téléphone: d.phone,
          Projet: d.project,
          "Type de bien": d.propertyType,
          "Surface (m²)": d.surface || "non précisée",
          "Adresse du bien": d.address,
          "Année de construction": d.constructionYear
            ? `${d.constructionPeriod} (année exacte : ${d.constructionYear})`
            : d.constructionPeriod,
          ...(regulated ? { "Copropriété": opt("copro") } : {}),
          ...(showElecGas
            ? { "Installation électrique": opt("elec"), "Installation de gaz": opt("gas") }
            : {}),
          ...(showTermites
            ? {
                "Commune détectée": termite.result?.insee
                  ? `${termite.result.commune} (${termite.result.postcode}, INSEE ${termite.result.insee})`
                  : "non identifiée",
                "Arrêté préfectoral termites (vérification automatique Cerema)": termiteLabel(
                  termite.result ?? UNKNOWN_TERMITE,
                ),
              }
            : {}),
          ...(showDpeClass ? { "Classe DPE actuelle": opt("dpeClass") } : {}),
          ...(regulated
            ? {
                "Diagnostics recommandés":
                  recos
                    .filter((r) => r.status !== "extra")
                    .map((r) => `${ITEM_NAME[r.key] ?? r.key} (${STATUS[r.status].mail})`)
                    .join(", ") || "aucun",
              }
            : {}),
          "Diagnostics demandés": d.diagnostics.join(", "),
          ...(comboChecked ? { "Offre": "PPPT + DPE collectif" } : {}),
          ...(showCopro
            ? {
                "Copro — lots principaux": opt("coproLots"),
                "Copro — bâtiments": opt("coproBuildings"),
                "Copro — étages": opt("coproFloors"),
                "Copro — chauffage": opt("coproHeating"),
                "Copro — syndic": opt("coproSyndic"),
              }
            : {}),
          "Mode de chauffage": opt("heatingMode"),
          "Type de chauffage": opt("heatingType"),
          ...(showLotShares ? { "Tantièmes du lot (copropriété)": shares(fd, "lotShares") } : {}),
          "Eau chaude sanitaire": opt("hotWaterMode"),
          ...(isApartment ? { "Numéro de lot de copropriété": opt("lotNumber") } : {}),
          ...(showLotsOnly ? { "Nombre de lots principaux": opt("coproLots") } : {}),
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

  const progress = ((step + 1) / STEPS.length) * 100;
  const last = step === STEPS.length - 1;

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
            ref={formRef}
            onSubmit={onSubmit}
            className="scroll-mt-28 space-y-8 rounded-sm border border-gold/20 bg-card p-6 sm:p-10"
            noValidate
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-widest text-muted-foreground">
                <span>
                  Étape {step + 1} / {STEPS.length}
                  <span className="text-gold"> · {STEPS[step]}</span>
                </span>
                <span className="text-gold">{Math.round(progress)}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Progression du formulaire"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary"
              >
                <div className="h-full bg-gold transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
              <ol className="mt-3 hidden grid-cols-4 gap-2 text-[11px] uppercase tracking-widest sm:grid">
                {STEPS.map((s, i) => (
                  <li key={s} className={i <= step ? "text-gold" : "text-muted-foreground/60"}>
                    {i + 1}. {s}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-muted-foreground">
                Les champs marqués * sont obligatoires. Tous les autres sont facultatifs.
              </p>
            </div>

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

            {/* Étape 1 — projet et bien */}
            <div hidden={step !== 0} className="space-y-8">
              <fieldset>
                <legend className="font-display text-lg text-gold">Quel est votre projet ? *</legend>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {PROJECTS.map(({ value, icon: Icon }) => (
                    <label
                      key={value}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-sm border px-4 py-4 text-sm font-medium transition-all has-focus-visible:ring-2 has-focus-visible:ring-gold",
                        project === value
                          ? "border-gold bg-gold/10 text-gold shadow-[var(--shadow-gold)]"
                          : "border-gold/25 bg-background text-foreground/85 hover:border-gold/60",
                      )}
                    >
                      <input
                        type="radio"
                        name="project"
                        value={value}
                        checked={project === value}
                        onChange={() => set("project")(value)}
                        className="sr-only"
                      />
                      <Icon className="h-5 w-5 shrink-0 text-gold" />
                      {value}
                    </label>
                  ))}
                </div>
                {errors.project && <div className="mt-2 text-xs text-destructive">{errors.project}</div>}
              </fieldset>

              <div>
                <h3 className="font-display text-lg text-gold">Votre bien</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="devis-propertyType"
                      className="block text-xs uppercase tracking-widest text-gold"
                    >
                      Type de bien *
                    </label>
                    <select
                      id="devis-propertyType"
                      name="propertyType"
                      value={propertyType}
                      onChange={(e) => selectPropertyType(e.target.value)}
                      required
                      aria-invalid={errors.propertyType ? true : undefined}
                      className={selectCls}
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
                      value={a.constructionPeriod}
                      onChange={(e) => set("constructionPeriod")(e.target.value)}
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
                  <Field
                    label="Année exacte"
                    name="constructionYear"
                    error={errors.constructionYear}
                    onChange={set("constructionYear")}
                  />
                  <Field label="Surface (m²)" name="surface" error={errors.surface} />
                  <Field
                    label="Adresse du bien"
                    name="address"
                    error={errors.address}
                    className="sm:col-span-2"
                    onChange={setAddress}
                    required
                  />
                  {showTermites && (termite.loading || termite.result) && (
                    <TermiteNotice loading={termite.loading} result={termite.result} />
                  )}
                  {isApartment && <Field label="Numéro de lot de copropriété" name="lotNumber" />}
                  {showLotsOnly && <Field label="Nombre de lots principaux" name="coproLots" />}
                </div>
              </div>
            </div>

            {/* Étape 2 — caractéristiques */}
            <div hidden={step !== 1} className="space-y-8">
              {regulated && (
                <div>
                  <h3 className="font-display text-lg text-gold">Quelques précisions</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ces réponses affinent vos recommandations. En cas de doute, choisissez « {UNKNOWN} » :
                    votre diagnostiqueur vérifiera.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Le bien est-il en copropriété ?"
                      name="copro"
                      options={YES_NO_UNKNOWN}
                      value={a.copro}
                      onChange={set("copro")}
                    />
                    {showElecGas && (
                      <>
                        <SelectField
                          label="Installation électrique"
                          name="elec"
                          options={[OVER_15, UNDER_15, UNKNOWN]}
                          value={a.elec}
                          onChange={set("elec")}
                        />
                        <SelectField
                          label="Installation de gaz"
                          name="gas"
                          options={[OVER_15, UNDER_15, NO_GAS, UNKNOWN]}
                          value={a.gas}
                          onChange={set("gas")}
                        />
                      </>
                    )}
                    {showDpeClass && (
                      <SelectField
                        label="Classe énergie du DPE (si déjà réalisé)"
                        name="dpeClass"
                        options={["A, B, C ou D", "E", "F", "G", "Pas encore de DPE", UNKNOWN]}
                        value={a.dpeClass}
                        onChange={set("dpeClass")}
                      />
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-sm border border-gold/20 bg-background/40">
                <button
                  type="button"
                  onClick={() => setShowPropertyDetails((open) => !open)}
                  aria-expanded={showPropertyDetails}
                  aria-controls="devis-precisions-facultatives"
                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left sm:p-5"
                >
                  <span className="min-w-0">
                    <span className="block font-display text-lg text-gold">
                      Chauffage, eau chaude & tantièmes
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Facultatif — à compléter si vous avez ces informations.
                    </span>
                  </span>
                  <ChevronDown
                    className={cn("h-5 w-5 shrink-0 text-gold transition-transform", showPropertyDetails && "rotate-180")}
                  />
                </button>
                <div
                  id="devis-precisions-facultatives"
                  hidden={!showPropertyDetails}
                  className="border-t border-gold/15 px-4 pb-4 pt-4 sm:px-5 sm:pb-5"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <SelectField
                      label="Mode de chauffage"
                      name="heatingMode"
                      options={["Individuel", "Collectif", "Mixte", "Aucun chauffage", "Inconnu"]}
                      onChange={set("heatingMode")}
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
              </div>
            </div>

            {/* Étape 3 — diagnostics recommandés */}
            <div hidden={step !== 2} className="space-y-8">
              <div className="rounded-sm border border-gold/40 bg-background/60 p-4 sm:p-6">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
                  <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gold" />
                  <div className="min-w-0">
                    <h3 className="font-display text-xl text-foreground">
                      {regulated ? "Vos diagnostics recommandés" : "Vos prestations"}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {regulated
                        ? [project, propertyType, a.constructionYear || a.constructionPeriod].filter(Boolean).join(" · ")
                        : "Sélectionnez les prestations qui vous intéressent."}
                    </p>
                  </div>
                </div>

                {packKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => toggle(packKeys, true)}
                    disabled={packDone}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-sm border border-gold/60 px-5 py-3 text-xs font-semibold uppercase tracking-widest text-gold transition-colors hover:bg-gold/10 disabled:cursor-default disabled:opacity-60 sm:w-auto"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    {packDone
                      ? `Pack complet ${project.toLowerCase()} sélectionné`
                      : `Sélectionner le pack complet ${project.toLowerCase()}`}
                  </button>
                )}

                {groups.map(
                  ({ status, items }) =>
                    items.length > 0 && (
                      <div key={status} className="mt-6">
                        {status === "extra" && regulated && (
                          <button
                            type="button"
                            onClick={() => setShowExtras((open) => !open)}
                            aria-expanded={showExtras}
                            aria-controls="prestations-extra"
                            className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-sm border border-gold/30 px-4 py-3 text-left text-xs font-semibold uppercase tracking-widest text-gold transition-colors hover:bg-gold/10"
                          >
                            <span className="min-w-0">
                              {showExtras
                                ? "Masquer les prestations complémentaires"
                                : "Ajouter d'autres prestations"}
                              {selectedExtraCount > 0 && (
                                <span className="mt-1 block normal-case tracking-normal text-muted-foreground">
                                  {selectedExtraCount} prestation{selectedExtraCount > 1 ? "s" : ""} sélectionnée{selectedExtraCount > 1 ? "s" : ""}
                                </span>
                              )}
                            </span>
                            <ChevronDown
                              className={cn("h-4 w-4 shrink-0 transition-transform", showExtras && "rotate-180")}
                            />
                          </button>
                        )}
                        <div
                          id={`prestations-${status}`}
                          hidden={status === "extra" && regulated && !showExtras}
                        >
                        {regulated && (
                          <div className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-gold/90">
                            {STATUS[status].title}
                          </div>
                        )}
                        <div className={cn("grid gap-3", status === "extra" && "sm:grid-cols-2")}>
                          {items.map((item) => {
                            const Icon = item.icon;
                            const reco = recoByKey.get(item.key);
                            return (
                              <label
                                key={item.key}
                                className={cn(
                                  "flex cursor-pointer items-start gap-3 rounded-sm border bg-background p-4 text-sm transition-colors hover:border-gold/70",
                                  status === "required" && "border-gold/60 bg-gold/5",
                                  status === "potential" && "border-dashed border-gold/45",
                                  status === "extra" && "border-gold/20",
                                )}
                              >
                                <input
                                  type="checkbox"
                                  name="diagnostics"
                                  value={item.name}
                                  checked={isOn(item.key)}
                                  onChange={(e) => toggle([item.key], e.target.checked)}
                                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--gold)]"
                                />
                                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                                <span className="min-w-0 flex-1">
                                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className="text-foreground">{item.name}</span>
                                    {regulated && status !== "extra" && (
                                      <span
                                        className={cn(
                                          "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                                          status === "required"
                                            ? "bg-gold text-primary-foreground"
                                            : "border border-gold/50 text-gold",
                                        )}
                                      >
                                        {STATUS[status].badge}
                                      </span>
                                    )}
                                  </span>
                                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                                    {reco?.reason ?? item.short}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                          {status === "extra" && (
                            <label className={`${checkCls} border-gold/50 sm:col-span-2`}>
                              <input
                                type="checkbox"
                                checked={comboChecked}
                                onChange={(e) => toggle(comboKeys, e.target.checked)}
                                className="mt-0.5 h-4 w-4 accent-[var(--gold)]"
                              />
                              <span className="text-gold">Offre PPPT + DPE collectif</span>
                            </label>
                          )}
                        </div>
                        </div>
                      </div>
                    ),
                )}

                {errors.diagnostics && (
                  <div className="mt-4 text-xs text-destructive">{errors.diagnostics}</div>
                )}

                {regulated && (
                  <div className="mt-6 flex gap-3 rounded-sm border border-gold/30 bg-gold/5 p-4 text-xs leading-relaxed text-foreground/85">
                    <ShieldCheck className="h-5 w-5 shrink-0 text-gold" />
                    <p>
                      Cette recommandation est indicative et repose sur les informations renseignées.
                      Votre expert Diag Veritas vérifiera les obligations réglementaires applicables à
                      votre bien avant de finaliser votre devis.
                    </p>
                  </div>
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
            </div>

            {/* Étape 4 — coordonnées */}
            <div hidden={!last} className="space-y-8">
              <div>
                <h3 className="font-display text-lg text-gold">Vos coordonnées</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Nom & prénom" name="name" error={errors.name} required />
                  <Field label="Téléphone" name="phone" type="tel" error={errors.phone} required />
                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    error={errors.email}
                    className="sm:col-span-2"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="devis-message"
                  className="block text-xs uppercase tracking-widest text-gold"
                >
                  Message (facultatif)
                </label>
                <textarea
                  id="devis-message"
                  name="message"
                  rows={4}
                  placeholder="Précisez vos délais, contraintes, etc."
                  className="mt-2 w-full rounded-sm border border-gold/30 bg-background px-4 py-3 text-sm text-foreground focus:border-gold focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goTo(step - 1)}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-gold/40 px-6 py-4 text-sm uppercase tracking-widest text-foreground/80 transition-colors hover:bg-gold/10"
                >
                  <ArrowLeft className="h-4 w-4" /> Précédent
                </button>
              ) : (
                <span />
              )}
              {last ? (
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm bg-gold px-7 py-4 text-sm font-semibold uppercase tracking-widest text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-90 disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Envoi en cours…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 shrink-0" /> Recevoir mon devis personnalisé gratuitement
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex items-center justify-center gap-2 rounded-sm bg-gold px-8 py-4 text-sm font-semibold uppercase tracking-widest text-primary-foreground shadow-[var(--shadow-gold)] hover:opacity-90"
                >
                  Continuer <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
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

const CATALOG: Item[] = [
  ...DIAGNOSTICS.slice(0, 9).map((d) => ({ key: d.slug, name: label(d.slug), icon: d.icon, short: d.short })),
  {
    key: AUDIT_KEY,
    name: "Audit énergétique réglementaire",
    icon: ClipboardCheck,
    short: "Scénarios de travaux chiffrés pour la vente d'un logement énergivore en monopropriété.",
  },
  ...DIAGNOSTICS.slice(9).map((d) => ({ key: d.slug, name: label(d.slug), icon: d.icon, short: d.short })),
  {
    key: TERTIAIRE_KEY,
    name: TERTIAIRE,
    icon: Building2,
    short: "Diagnostics adaptés aux locaux professionnels et commerciaux.",
  },
];
const ITEM_NAME: Record<string, string> = Object.fromEntries(CATALOG.map((i) => [i.key, i.name]));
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

function TermiteNotice({ loading, result }: { loading: boolean; result: TermiteResult | null }) {
  const place = result?.insee ? `${result.commune} (${result.postcode})` : "";
  const date = result?.decreeDate ? ` (arrêté du ${result.decreeDate})` : "";
  let text = "Vérification de la zone termites…";
  if (!loading && result) {
    if (result.zone === "yes") {
      text = `${place} : commune couverte par un arrêté préfectoral termites${date}. Le diagnostic termites est présélectionné.`;
    } else if (result.zone === "no") {
      text = `${place} : aucun arrêté préfectoral termites recensé. Le diagnostic termites n'est pas présélectionné.`;
    } else if (result.zone === "partial") {
      text = `${place} : commune partiellement concernée par un arrêté préfectoral termites${date}. ${TERMITE_VERIFY}.`;
    } else {
      text = result.insee
        ? `${place} : donnée officielle indisponible. ${TERMITE_VERIFY}.`
        : `Commune non reconnue : précisez la ville et le code postal pour la vérification automatique. ${TERMITE_VERIFY}.`;
    }
  }
  return (
    <div
      role="status"
      data-testid="termite-notice"
      className="flex items-start gap-3 rounded-sm border border-gold/20 bg-background/40 px-4 py-3 text-xs text-muted-foreground sm:col-span-2"
    >
      {loading ? (
        <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-gold" aria-hidden />
      ) : (
        <Bug className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden />
      )}
      <p>
        <span className="text-foreground">{text}</span>{" "}
        {!loading && result?.decreeUrl && (
          <a href={result.decreeUrl} target="_blank" rel="noopener noreferrer" className="text-gold underline">
            Consulter l'arrêté
          </a>
        )}
        {!loading && result && result.zone !== "unknown" && (
          <span className="block pt-1">Source officielle : Cerema, base nationale des arrêtés préfectoraux termites.</span>
        )}
      </p>
    </div>
  );
}

function SelectField({
  label: text,
  name,
  options,
  onChange,
  value,
}: {
  label: string;
  name: string;
  options: string[];
  onChange?: (v: string) => void;
  value?: string;
}) {
  return (
    <div>
      <label htmlFor={`devis-${name}`} className="block text-xs uppercase tracking-widest text-gold">
        {text} (facultatif)
      </label>
      <select
        id={`devis-${name}`}
        name={name}
        {...(value === undefined ? { defaultValue: "" } : { value })}
        onChange={(e) => onChange?.(e.target.value)}
        className={selectCls}
      >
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
  onChange,
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  error?: string;
  className?: string;
  onChange?: (v: string) => void;
  required?: boolean;
}) {
  const id = `devis-${name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs uppercase tracking-widest text-gold">
        {label} {required ? "*" : "(facultatif)"}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        onChange={(e) => onChange?.(e.target.value)}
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