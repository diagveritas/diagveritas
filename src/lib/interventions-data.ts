/**
 * Interventions réelles en copropriété. N'ajouter que des missions effectivement réalisées,
 * avec l'accord du client et des photographies autorisées et anonymisées.
 */
export interface Intervention {
  id: string;
  title: string;
  /** Commune */
  city: string;
  /** Type de prestation (PPPT, DTG, DPE collectif…) */
  service: string;
  lots: number;
  /** Description du bâtiment */
  building: string;
  /** Résumé de l'intervention */
  summary: string;
  photos: { url: string; alt: string }[];
}

export const INTERVENTIONS: Intervention[] = [];
