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

/** Départements d'intervention : servent uniquement à départager des communes homonymes saisies sans code postal. */
const SERVICE_DEPARTMENTS = ["75", "77", "78", "91", "92", "93", "94", "95", "60"];

export interface GeoCandidate {
  city: string;
  postcode: string;
  citycode: string;
  score: number;
  lon: number;
  lat: number;
}

/** Minuscules, sans accents ni ponctuation, « St » → « saint », entouré d'espaces pour comparer des mots entiers. */
export function normalizePlace(text: string): string {
  const flat = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bst\b/g, "saint")
    .replace(/\bste\b/g, "sainte")
    .trim();
  return ` ${flat} `;
}

/**
 * Choisit la commune parmi les propositions du géocodeur, sans jamais deviner :
 * - code postal saisi : seules les propositions portant ce code postal comptent ;
 * - sinon : le nom de la commune doit figurer dans la saisie (le dernier nom écrit l'emporte) ;
 * - communes homonymes : on garde celle de la zone d'intervention si elle est unique ;
 * - plusieurs communes encore possibles : null, le formulaire affiche « vérification par votre diagnostiqueur ».
 */
export function pickCommune(input: string, candidates: GeoCandidate[]): GeoCandidate | null {
  const text = normalizePlace(input);
  const postcode = /\b\d{5}\b/.exec(input)?.[0];
  let pool: GeoCandidate[];
  if (postcode) {
    pool = candidates.filter((c) => c.postcode === postcode && c.score >= MIN_SCORE);
  } else {
    const typedCity = !/\d/.test(input);
    const ranked = candidates
      .map((c) => {
        const name = normalizePlace(c.city);
        const at = name.trim() ? text.lastIndexOf(name) : -1;
        // Ville seule, écrite en abrégé (« Saint-Ouen » pour « Saint-Ouen-sur-Seine »).
        const prefix = at < 0 && typedCity && text.trim().length >= 3 && name.startsWith(text.trimEnd() + " ");
        return { c, end: at < 0 ? -1 : at + name.length, len: name.length, prefix };
      })
      .filter((r) => r.end >= 0 || r.prefix);
    const exact = ranked.filter((r) => r.end >= 0);
    if (exact.length > 0) {
      const end = Math.max(...exact.map((r) => r.end));
      const len = Math.max(...exact.filter((r) => r.end === end).map((r) => r.len));
      pool = exact.filter((r) => r.end === end && r.len === len).map((r) => r.c);
    } else {
      pool = ranked.map((r) => r.c);
    }
  }
  const distinct = (list: GeoCandidate[]) => new Set(list.map((c) => communeInsee(c.citycode))).size;
  if (distinct(pool) > 1) {
    const local = pool.filter((c) => SERVICE_DEPARTMENTS.includes(c.citycode.slice(0, 2)));
    if (local.length > 0) pool = local;
  }
  return distinct(pool) === 1 ? (pool[0] ?? null) : null;
}

async function geocode(params: Record<string, string>, signal: AbortSignal): Promise<GeoCandidate[]> {
  const geo = (await getJson(GEOCODER, { ...params, limit: "15" }, signal)) as {
    features?: { geometry?: { coordinates?: unknown[] }; properties?: Attrs }[];
  };
  const out: GeoCandidate[] = [];
  for (const f of geo.features ?? []) {
    const p = f.properties ?? {};
    const [lon, lat] = f.geometry?.coordinates ?? [];
    const citycode = str(p["citycode"]);
    if (!citycode || typeof lon !== "number" || typeof lat !== "number") continue;
    out.push({
      city: str(p["city"]),
      postcode: str(p["postcode"]),
      citycode,
      score: typeof p["score"] === "number" ? p["score"] : 0,
      lon,
      lat,
    });
  }
  return out;
}

async function findCommune(address: string, signal: AbortSignal): Promise<GeoCandidate | null> {
  const q = address.slice(0, 200);
  const postcode = /\b\d{5}\b/.exec(address)?.[0];
  const found = pickCommune(address, await geocode(postcode ? { q, postcode } : { q }, signal));
  if (found) return found;
  // Saisie réduite au code postal ou au nom de la ville : on interroge directement les communes.
  return pickCommune(address, await geocode({ q, type: "municipality", ...(postcode ? { postcode } : {}) }, signal));
}

export async function lookupTermiteZone(address: string, outer: AbortSignal): Promise<TermiteResult> {
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  outer.addEventListener("abort", abort);
  const timer = setTimeout(abort, TIMEOUT_MS);
  let base = UNKNOWN_TERMITE;
  try {
    const picked = await findCommune(address, ctrl.signal);
    if (!picked) return UNKNOWN_TERMITE;
    const { citycode, lon, lat } = picked;
    const p = { city: picked.city, postcode: picked.postcode } as Attrs;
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
