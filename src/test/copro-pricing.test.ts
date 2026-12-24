import { describe, expect, it } from "vitest";
import { COPRO_FROM, COPRO_MAX_SAVING, COPRO_PRICE_GRID, formatEuro, packSaving } from "@/lib/copro-pricing";
import { DIAGNOSTICS } from "@/lib/diagnostics-data";

describe("grille tarifaire copropriété", () => {
  it("reprend la grille du client, économies comprises", () => {
    expect(COPRO_PRICE_GRID.map((r) => [r.lots, r.dpe, r.pppt, r.pack, packSaving(r)])).toEqual([
      ["2 à 5", 450, 590, 890, 150],
      ["6 à 10", 650, 790, 1190, 250],
      ["11 à 15", 850, 990, 1490, 350],
      ["16 à 20", 990, 1190, 1790, 390],
      ["21 à 30", 1290, 1490, 2290, 490],
      ["31 à 50", 1690, 1990, 2990, 690],
    ]);
  });

  it("affiche les prix d'appel 450 / 590 / 890 € et jusqu'à 690 € d'économie", () => {
    expect(COPRO_FROM).toEqual({ dpe: 450, pppt: 590, pack: 890 });
    expect(COPRO_MAX_SAVING).toBe(690);
  });

  it("aligne les fiches diagnostics sur la grille", () => {
    const from = (slug: string) => DIAGNOSTICS.find((d) => d.slug === slug)?.priceFrom;
    expect(from("dpe-immeuble")).toBe(450);
    expect(from("pppt")).toBe(590);
  });

  it("formate les milliers", () => {
    expect(formatEuro(1190)).toBe("1\u00a0190\u00a0€");
    expect(formatEuro(450)).toBe("450\u00a0€");
  });
});
