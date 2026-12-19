import { describe, expect, it } from "vitest";
import { recommend, AUDIT_KEY, type RecoInput } from "@/lib/devis-recommendations";

const base: RecoInput = {
  project: "Vente", propertyType: "Appartement", constructionPeriod: "De 1949 à 1974", constructionYear: "",
  copro: "Oui", elec: "Plus de 15 ans", gas: "Pas de gaz", termites: "no", dpeClass: "",
};
const run = (o: Partial<RecoInput>) => {
  const r = recommend({ ...base, ...o }, 2026);
  return Object.fromEntries(r.map((x) => [x.key, x.status]));
};

describe("recommandation des diagnostics", () => {
  it("vente d'un appartement de 1960 en copropriété", () => {
    expect(run({})).toEqual({
      dpe: "required", amiante: "required", electricite: "required", erp: "potential", "loi-carrez": "required",
    });
  });
  it("plomb seulement avant 1949", () => {
    expect(run({ constructionPeriod: "Avant 1949" })["plomb"]).toBe("required");
    expect(run({ constructionYear: "1950" })["plomb"]).toBeUndefined();
  });
  it("amiante : vente obligatoire, location d'une maison non exigée, rien après 1997", () => {
    expect(run({ project: "Location" })["amiante"]).toBe("required");
    expect(run({ project: "Location", propertyType: "Maison" })["amiante"]).toBe("extra");
    expect(run({ constructionPeriod: "De 2001 à 2012" })["amiante"]).toBeUndefined();
  });
  it("« Je ne sais pas » n'efface jamais une obligation possible", () => {
    const r = run({ elec: "Je ne sais pas", gas: "Je ne sais pas", termites: "unknown", copro: "Je ne sais pas", constructionPeriod: "Année inconnue" });
    for (const k of ["electricite", "gaz", "termites", "loi-carrez", "plomb", "amiante"]) expect(r[k]).toBe("potential");
  });
  it("ERP et termites jamais déclarés d'office", () => {
    expect(run({})["erp"]).toBe("potential");
    expect(run({})["termites"]).toBeUndefined();
    expect(run({ termites: "yes" })["termites"]).toBe("required");
    expect(run({ termites: "partial" })["termites"]).toBe("potential");
    expect(run({ termites: "unknown" })["termites"]).toBe("potential");
    expect(run({ project: "Location", termites: "yes" })["termites"]).toBeUndefined();
  });
  it("Carrez en vente, Boutin en location", () => {
    expect(run({ project: "Location" })["loi-carrez"]).toBeUndefined();
    expect(run({ project: "Location" })["loi-boutin"]).toBe("required");
    expect(run({})["loi-boutin"]).toBeUndefined();
  });
  it("audit énergétique : maison en monopropriété classée E, F ou G en vente", () => {
    const house = { propertyType: "Maison", copro: "Non" };
    expect(run({ ...house, dpeClass: "F" })[AUDIT_KEY]).toBe("required");
    expect(run({ ...house, dpeClass: "A, B, C ou D" })[AUDIT_KEY]).toBeUndefined();
    expect(run({ ...house, dpeClass: "Je ne sais pas" })[AUDIT_KEY]).toBe("potential");
    expect(run({ dpeClass: "G" })[AUDIT_KEY]).toBeUndefined();
    expect(run({ ...house, project: "Location", dpeClass: "G" })[AUDIT_KEY]).toBeUndefined();
  });
  it("local commercial : ni plomb, ni électricité, ni gaz, ni Boutin", () => {
    const r = run({ project: "Location", propertyType: "Local commercial", constructionPeriod: "Avant 1949", gas: "Plus de 15 ans" });
    expect(r["dpe"]).toBe("required");
    for (const k of ["plomb", "electricite", "gaz", "loi-boutin"]) expect(r[k]).toBeUndefined();
  });
  it("autre prestation : aucune recommandation réglementaire", () => {
    expect(recommend({ ...base, project: "Autre prestation" }, 2026)).toEqual([]);
  });
});

import { zoneFromCode, communeInsee, pickCommune, type GeoCandidate } from "@/lib/termites-zone";

describe("zone termites (données Cerema)", () => {
  it("O = commune entière, P = partielle, N = aucun arrêté, sinon inconnu", () => {
    expect(zoneFromCode("O")).toBe("yes");
    expect(zoneFromCode("P")).toBe("partial");
    expect(zoneFromCode("N")).toBe("no");
    expect(zoneFromCode(" ")).toBe("unknown");
    expect(zoneFromCode(null)).toBe("unknown");
  });
  it("les arrondissements sont rattachés à leur commune", () => {
    expect(communeInsee("75111")).toBe("75056");
    expect(communeInsee("93048")).toBe("93048");
  });
});

describe("choix de la commune à partir de l'adresse saisie", () => {
  const c = (city: string, postcode: string, citycode: string, score = 0.9): GeoCandidate => ({
    city, postcode, citycode, score, lon: 2.4, lat: 48.9,
  });
  it("ville seule : la commune dont le nom est saisi, pas une rue homonyme ailleurs", () => {
    expect(pickCommune("Meaux", [c("Pacé", "35740", "35210", 0.96), c("Meaux", "77100", "77284")])?.citycode).toBe("77284");
    expect(pickCommune("Drancy", [c("Drancy", "93700", "93029")])?.citycode).toBe("93029");
  });
  it("homonymes sans code postal : commune de la zone d'intervention", () => {
    expect(pickCommune("Saint-Denis", [c("Saint-Denis", "97400", "97411"), c("Saint-Denis", "93200", "93066")])?.citycode).toBe("93066");
    expect(pickCommune("St Denis", [c("Saint-Denis", "97400", "97411"), c("Saint-Denis", "93200", "93066")])?.citycode).toBe("93066");
  });
  it("le code postal saisi l'emporte", () => {
    expect(pickCommune("Saint-Denis 97400", [c("Saint-Denis", "93200", "93066"), c("Saint-Denis", "97400", "97411")])?.citycode).toBe("97411");
  });
  it("la ville écrite en dernier l'emporte sur un nom de rue", () => {
    expect(pickCommune("10 rue de Paris Montreuil", [c("Paris", "75011", "75111"), c("Montreuil", "93100", "93048")])?.citycode).toBe("93048");
  });
  it("sans ville reconnaissable ou avec plusieurs communes possibles : aucune réponse", () => {
    expect(pickCommune("rue de la paix", [c("Cherbourg-en-Cotentin", "50100", "50129", 0.98)])).toBeNull();
    expect(pickCommune("Saint-Ouen", [c("Saint-Ouen-sur-Seine", "93400", "93070"), c("Saint-Ouen-l'Aumône", "95310", "95572")])).toBeNull();
  });
});
