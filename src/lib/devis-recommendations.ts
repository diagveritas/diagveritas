// Recommandation indicative des diagnostics pour le formulaire /devis.
import type { TermiteZone } from "./termites-zone";
import { TERMITE_VERIFY } from "./termites-zone";

// Règle d'or : une réponse inconnue ne vaut jamais « pas d'obligation » → statut "potential".

export type RecoStatus = "required" | "potential" | "extra";

export interface RecoInput {
  project: string;
  propertyType: string;
  constructionPeriod: string;
  constructionYear: string;
  copro: string;
  elec: string;
  gas: string;
  /** Résultat de la vérification officielle (Cerema), jamais une réponse saisie par le client. */
  termites: TermiteZone;
  dpeClass: string;
}

export interface Reco {
  key: string;
  status: RecoStatus;
  reason: string;
}

export const AUDIT_KEY = "audit-energetique";
export const TERTIAIRE_KEY = "tertiaire";
export const UNKNOWN = "Je ne sais pas";
export const OVER_15 = "Plus de 15 ans";
export const UNDER_15 = "Moins de 15 ans";
export const NO_GAS = "Pas de gaz";

const VERIFY = "À vérifier par votre diagnostiqueur";

type Tri = "yes" | "no" | "unknown";

function exactYear(a: RecoInput): number | null {
  const y = Number(a.constructionYear);
  return /^\d{4}$/.test(a.constructionYear.trim()) && Number.isFinite(y) ? y : null;
}

function before1949(a: RecoInput): Tri {
  const y = exactYear(a);
  if (y !== null) return y < 1949 ? "yes" : "no";
  if (a.constructionPeriod === "Avant 1949") return "yes";
  if (!a.constructionPeriod || a.constructionPeriod === "Année inconnue") return "unknown";
  return "no";
}

// Le critère légal est la date du permis de construire (1er juillet 1997), pas l'année d'achèvement.
function permitBefore1997(a: RecoInput): Tri {
  const y = exactYear(a);
  if (y !== null) return y < 1997 ? "yes" : y <= 1998 ? "unknown" : "no";
  switch (a.constructionPeriod) {
    case "Avant 1949":
    case "De 1949 à 1974":
    case "De 1975 à 1988":
    case "De 1989 au 30 juin 1997":
      return "yes";
    case "Du 1er juillet 1997 à 2000":
      return "unknown";
    case "":
    case "Année inconnue":
      return "unknown";
    default:
      return "no";
  }
}

export function recommend(a: RecoInput, currentYear: number): Reco[] {
  const sale = a.project === "Vente";
  const rental = a.project === "Location";
  if (!sale && !rental) return [];

  const out: Reco[] = [];
  const add = (key: string, status: RecoStatus, reason: string) => out.push({ key, status, reason });

  const type = a.propertyType;
  const commercial = type === "Local commercial";
  const housing = type === "Appartement" || type === "Maison" || type === "Immeuble";
  const op = sale ? "vente" : "location";
  // Statut d'une obligation propre aux logements quand la nature du bien n'est pas certaine.
  const housingStatus: RecoStatus = housing ? "required" : "potential";
  const natureNote = housing ? "" : ` ${VERIFY} selon la nature du bien.`;

  // DPE
  if (commercial) {
    add("dpe", "required", `DPE tertiaire à fournir pour la ${op} d'un local, sauf exemption réglementaire.`);
  } else if (housing) {
    add("dpe", "required", `Obligatoire pour toute ${op} d'un logement, sauf exemption réglementaire.`);
  } else {
    add("dpe", "potential", `Obligatoire pour la ${op} de la plupart des bâtiments. ${VERIFY}.`);
  }

  // Amiante
  const p97 = permitBefore1997(a);
  if (p97 !== "no") {
    const lead =
      p97 === "yes"
        ? "Permis de construire antérieur au 1er juillet 1997 : "
        : `${VERIFY} : si le permis de construire est antérieur au 1er juillet 1997, `;
    if (sale) {
      add("amiante", p97 === "yes" ? "required" : "potential", `${lead}état amiante obligatoire pour la vente.`);
    } else if (type === "Maison") {
      add("amiante", "extra", "Non exigé pour la location d'une maison individuelle, mais utile pour sécuriser votre dossier.");
    } else if (type === "Appartement") {
      add(
        "amiante",
        p97 === "yes" ? "required" : "potential",
        `${lead}dossier amiante des parties privatives (DAPP) à tenir à la disposition du locataire.`,
      );
    } else {
      add("amiante", "potential", `${lead}dossier amiante à tenir à la disposition de l'occupant. À confirmer selon le bien.`);
    }
  }

  // Plomb (logements uniquement)
  if (!commercial) {
    const p49 = before1949(a);
    if (p49 === "yes") {
      add("plomb", housingStatus, `Logement construit avant le 1er janvier 1949 : constat plomb (CREP) obligatoire.${natureNote}`);
    } else if (p49 === "unknown") {
      add("plomb", "potential", `${VERIFY} : obligatoire si le logement a été construit avant le 1er janvier 1949.`);
    }
  }

  // Électricité & gaz (logements uniquement)
  if (!commercial) {
    const y = exactYear(a);
    const recent = y !== null && currentYear - y < 15;
    if (a.elec === OVER_15) {
      add("electricite", housingStatus, `Installation électrique de plus de 15 ans.${natureNote}`);
    } else if (a.elec !== UNDER_15 && !recent) {
      add("electricite", "potential", `Ancienneté de l'installation électrique non connue. ${VERIFY} : obligatoire au-delà de 15 ans.`);
    }
    if (a.gas === OVER_15) {
      add("gaz", housingStatus, `Installation intérieure de gaz de plus de 15 ans.${natureNote}`);
    } else if (a.gas !== UNDER_15 && a.gas !== NO_GAS && !recent) {
      add("gaz", "potential", `Présence ou ancienneté de l'installation de gaz non connue. ${VERIFY} : obligatoire au-delà de 15 ans.`);
    }
  }

  // ERP : jamais déclaré d'office, la zone se vérifie sur données officielles.
  add(
    "erp",
    "potential",
    "Obligatoire si l'adresse se situe dans une zone à risques réglementée (plan de prévention, sismicité, radon, sols pollués…). Votre expert vérifie la situation exacte du bien.",
  );

  // Termites (vente uniquement)
  if (sale) {
    if (a.termites === "yes") {
      add("termites", "required", "Vente d'un bien situé dans une commune couverte par un arrêté préfectoral termites (source : Cerema).");
    } else if (a.termites === "partial") {
      add("termites", "potential", `Commune partiellement concernée par un arrêté préfectoral termites. ${TERMITE_VERIFY} selon le périmètre exact de l'arrêté.`);
    } else if (a.termites !== "no") {
      add("termites", "potential", `${TERMITE_VERIFY} : obligatoire uniquement si le bien se situe dans une zone couverte par un arrêté préfectoral termites.`);
    }
  }

  // Loi Carrez (vente d'un lot de copropriété)
  if (sale && type !== "Immeuble") {
    if (a.copro === "Oui") {
      add("loi-carrez", "required", "Vente d'un lot de copropriété : mesurage Loi Carrez obligatoire.");
    } else if (a.copro !== "Non") {
      add("loi-carrez", "potential", `${VERIFY} : obligatoire si le bien est un lot de copropriété.`);
    }
  }

  // Loi Boutin (location d'habitation)
  if (rental && !commercial) {
    if (type === "Appartement" || type === "Maison") {
      add("loi-boutin", "required", "Surface habitable à mentionner dans le bail d'un logement loué en résidence principale.");
    } else {
      add("loi-boutin", "potential", `Requis pour les locations d'habitation. ${VERIFY} selon la nature du bien.`);
    }
  }

  // Audit énergétique (vente, maison individuelle ou immeuble en monopropriété, classe E, F ou G)
  if (sale && (type === "Maison" || type === "Immeuble") && a.copro !== "Oui") {
    const efg = a.dpeClass === "E" || a.dpeClass === "F" || a.dpeClass === "G";
    const abcd = a.dpeClass === "A, B, C ou D";
    if (efg && a.copro === "Non") {
      add(AUDIT_KEY, "required", `Vente d'un bien en monopropriété classé ${a.dpeClass} au DPE : audit énergétique réglementaire obligatoire.`);
    } else if (efg) {
      add(AUDIT_KEY, "potential", `Bien classé ${a.dpeClass} au DPE : obligatoire s'il est en monopropriété. ${VERIFY}.`);
    } else if (!abcd) {
      add(AUDIT_KEY, "potential", "Obligatoire si le DPE classe le bien E, F ou G (monopropriété). À confirmer après le DPE.");
    }
  }

  if (commercial) {
    add(TERTIAIRE_KEY, "extra", "Diagnostics spécifiques aux locaux professionnels, selon l'usage et le bail.");
  }

  return out;
}
