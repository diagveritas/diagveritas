/**
 * Grille tarifaire copropriété (DPE collectif, PPPT, pack DPE + PPPT), par nombre de lots principaux.
 * Source unique : toutes les pages et les prix « à partir de » en découlent.
 */

/** Mention fiscale affichée à côté des prix copropriété ("" pour ne rien afficher). */
export const COPRO_PRICE_TAX: string = "TTC";

export interface CoproPriceRow {
  lots: string;
  dpe: number;
  pppt: number;
  pack: number;
}

export const COPRO_PRICE_GRID: CoproPriceRow[] = [
  { lots: "2 à 5", dpe: 450, pppt: 590, pack: 890 },
  { lots: "6 à 10", dpe: 650, pppt: 790, pack: 1190 },
  { lots: "11 à 15", dpe: 850, pppt: 990, pack: 1490 },
  { lots: "16 à 20", dpe: 990, pppt: 1190, pack: 1790 },
  { lots: "21 à 30", dpe: 1290, pppt: 1490, pack: 2290 },
  { lots: "31 à 50", dpe: 1690, pppt: 1990, pack: 2990 },
];

/** Au-delà de la grille : sur devis. */
export const COPRO_QUOTE_ONLY_LOTS = "Plus de 50";

/** Économie du pack par rapport aux deux prestations commandées séparément. */
export const packSaving = (row: CoproPriceRow) => row.dpe + row.pppt - row.pack;

export const COPRO_FROM = {
  dpe: Math.min(...COPRO_PRICE_GRID.map((r) => r.dpe)),
  pppt: Math.min(...COPRO_PRICE_GRID.map((r) => r.pppt)),
  pack: Math.min(...COPRO_PRICE_GRID.map((r) => r.pack)),
};

export const COPRO_MAX_SAVING = Math.max(...COPRO_PRICE_GRID.map(packSaving));

/** 1190 → « 1 190 € » (espaces insécables, identique côté serveur et navigateur). */
export function formatEuro(n: number): string {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0€`;
}

const taxSuffix = COPRO_PRICE_TAX ? `\u00a0${COPRO_PRICE_TAX}` : "";
/** « 450 € TTC » */
export const formatEuroTax = (n: number) => `${formatEuro(n)}${taxSuffix}`;

export const COPRO_PRICE_DISCLAIMER =
  "Tarifs indicatifs, pouvant varier selon la surface, la configuration, le nombre de bâtiments et la complexité de la copropriété. Un devis gratuit et personnalisé est établi pour chaque demande.";
