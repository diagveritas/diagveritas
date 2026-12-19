// Zone termites d'un bien, lue en direct dans deux sources publiques de l'État :
// - Base Adresse Nationale (Géoplateforme IGN) : adresse → commune, code postal, code INSEE, coordonnées ;
// - Cerema, base nationale des arrêtés préfectoraux termites (une ligne par commune).
// Aucune liste de communes n'est stockée ici : toute réponse absente ou douteuse vaut "unknown".

export type TermiteZone = "yes" | "no" | "partial" | "unknown";

export interface TermiteResult {
  zone: TermiteZone;
  commune: string;
  postcode: string;
  insee: string;
  decreeDate: string;
  decreeUrl: string;
}

export const TERMITE_VERIFY = "Vérification par votre diagnostiqueur";
export const UNKNOWN_TERMITE: TermiteResult = {
  zone: "unknown", commune: "", postcode: "", insee: "", decreeDate: "", decreeUrl: "",
};

const GEOCODER = "https://data.geopf.fr/geocodage/search";
const CEREMA =
  "https://cartagene.cerema.fr/server/rest/services/Hosted/commune_termite/FeatureServer/0/query";
const MIN_SCORE = 0.5;
const TIMEOUT_MS = 8000;

/** Statut publié par le Cerema : O = commune entière, P = commune partiellement concernée, N = aucun arrêté. */
export function zoneFromCode(code: unknown): TermiteZone {
  const c = typeof code === "string" ? code.trim().toUpperCase() : "";
  return c === "O" ? "yes" : c === "P" ? "partial" : c === "N" ? "no" : "unknown";
}

/** Les arrondissements de Paris, Lyon et Marseille sont rattachés à leur commune dans la base du Cerema. */
export function communeInsee(citycode: string): string {
  if (/^751\d\d$/.test(citycode)) return "75056";
  if (/^6938\d$/.test(citycode)) return "69123";
  if (/^132\d\d$/.test(citycode)) return "13055";
  return citycode;
}

export function termiteLabel(r: TermiteResult): string {
  const date = r.decreeDate ? ` (arrêté du ${r.decreeDate})` : "";
  switch (r.zone) {
    case "yes":
      return `Oui — commune couverte par un arrêté préfectoral termites${date}`;
    case "partial":
      return `Commune partiellement concernée${date} — ${TERMITE_VERIFY.toLowerCase()}`;
    case "no":
      return "Non — aucun arrêté préfectoral termites recensé pour la commune";
    default:
      return `Donnée indisponible — ${TERMITE_VERIFY.toLowerCase()}`;
  }
}

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

async function getJson(url: string, params: Record<string, string>, signal: AbortSignal): Promise<unknown> {
  const res = await fetch(`${url}?${new URLSearchParams(params)}`, { signal, credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

type Attrs = Record<string, unknown>;

async function ceremaQuery(params: Record<string, string>, signal: AbortSignal): Promise<Attrs | null> {
  const json = (await getJson(
    CEREMA,
    { ...params, outFields: "code_insee,nom_offici,termite,date_ap,lien_ap", returnGeometry: "false", f: "json" },
    signal,
  )) as { features?: { attributes?: Attrs }[]; error?: unknown };
  if (json.error || !Array.isArray(json.features)) throw new Error("Cerema: réponse invalide");
  // Une seule commune attendue : plusieurs résultats = situation ambiguë, on ne tranche pas.
  return json.features.length === 1 ? (json.features[0]?.attributes ?? null) : null;
}

export async function lookupTermiteZone(address: string, outer: AbortSignal): Promise<TermiteResult> {
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  outer.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT_MS);
  let base = UNKNOWN_TERMITE;
  try {
    const geo = (await getJson(GEOCODER, { q: address.slice(0, 200), limit: "1" }, ctrl.signal)) as {
      features?: { geometry?: { coordinates?: unknown[] }; properties?: Attrs }[];
    };
    const feature = geo.features?.[0];
    const p = feature?.properties ?? {};
    const [lon, lat] = feature?.geometry?.coordinates ?? [];
    const citycode = str(p["citycode"]);
    const score = typeof p["score"] === "number" ? p["score"] : 0;
    if (!citycode || score < MIN_SCORE || typeof lon !== "number" || typeof lat !== "number") {
      return UNKNOWN_TERMITE;
    }
    base = { ...UNKNOWN_TERMITE, commune: str(p["city"]), postcode: str(p["postcode"]), insee: citycode };

    // 1) Commune dont le contour contient le point exact de l'adresse ; 2) à défaut, code INSEE.
    const attrs =
      (await ceremaQuery(
        { geometry: `${lon},${lat}`, geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects" },
        ctrl.signal,
      )) ?? (await ceremaQuery({ where: `code_insee='${communeInsee(citycode).replace(/[^0-9AB]/gi, "")}'` }, ctrl.signal));
    if (!attrs) return base;

    const url = str(attrs["lien_ap"]);
    return {
      ...base,
      zone: zoneFromCode(attrs["termite"]),
      commune: base.commune || str(attrs["nom_offici"]),
      decreeDate: str(attrs["date_ap"]),
      decreeUrl: url.startsWith("https://") ? url : "",
    };
  } catch (err) {
    if (outer.aborted) throw err;
    console.error("[devis] zone termites indisponible", err);
    return base;
  } finally {
    clearTimeout(timer);
    outer.removeEventListener("abort", abort);
  }
}
