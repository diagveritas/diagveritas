/**
 * Contenu éditorial approfondi des prestations copropriété (PPPT, DTG, DPE collectif).
 * Sources réglementaires : loi n° 65-557 du 10 juillet 1965 (art. 14-2), CCH art. L731-1 à L731-5
 * (DTG), CCH art. L126-31 (DPE collectif), loi Climat et Résilience n° 2021-1104, décret n° 2022-780.
 */

export interface CoproSection {
  h2: string;
  paragraphs?: string[];
  bullets?: string[];
  subsections?: { h3: string; text: string }[];
}

export interface CoproPage {
  slug: "pppt" | "dtg" | "dpe-immeuble";
  h1: string;
  lead: string;
  sections: CoproSection[];
  /** Éléments examinés pendant la visite. */
  inspected?: { title: string; items: string[]; disclaimer: string };
  /** Afficher l'encart offre combinée PPPT + DPE collectif. */
  combo: boolean;
}

export const COPRO_SLUGS = ["pppt", "dtg", "dpe-immeuble"] as const;
export const COMBO_SLUGS = ["pppt", "dpe-immeuble"] as const;

export const COPRO_LABELS: Record<CoproPage["slug"], string> = {
  pppt: "PPPT",
  dtg: "DTG",
  "dpe-immeuble": "DPE collectif",
};

export const COPRO_PAGES: Record<CoproPage["slug"], CoproPage> = {
  pppt: {
    slug: "pppt",
    h1: "PPPT copropriété en Île-de-France",
    lead:
      "Le Projet de Plan Pluriannuel de Travaux (PPPT) donne au syndicat des copropriétaires une vision claire des travaux à engager sur les dix prochaines années. DIAG VERITAS accompagne les syndics professionnels, les syndics bénévoles et les conseils syndicaux à Paris, en Seine-Saint-Denis, en Seine-et-Marne, dans le Val-de-Marne et dans toute l'Île-de-France.",
    combo: true,
    sections: [
      {
        h2: "Qu'est-ce qu'un PPPT ?",
        paragraphs: [
          "Le PPPT est prévu par l'article 14-2 de la loi du 10 juillet 1965, créé par la loi Climat et Résilience du 22 août 2021. Il s'appuie sur une analyse du bâti et des équipements de l'immeuble ainsi que sur un diagnostic de performance énergétique (DPE collectif ou audit énergétique).",
          "Il liste les travaux nécessaires à la sauvegarde de l'immeuble, à la préservation de la santé et de la sécurité des occupants, à la réalisation d'économies d'énergie et à la réduction des émissions de gaz à effet de serre. Il estime leur coût, les hiérarchise et propose un échéancier sur dix ans.",
        ],
      },
      {
        h2: "Quelles copropriétés sont concernées en 2026 ?",
        paragraphs: [
          "Le PPPT concerne les immeubles en copropriété à destination partielle ou totale d'habitation de plus de 15 ans, cette ancienneté s'appréciant à compter de la date de réception des travaux de construction. L'obligation est entrée en vigueur progressivement :",
        ],
        bullets: [
          "Depuis le 1er janvier 2023 : copropriétés de plus de 200 lots.",
          "Depuis le 1er janvier 2024 : copropriétés de 51 à 200 lots.",
          "Depuis le 1er janvier 2025 : copropriétés de 50 lots au plus, y compris les petites copropriétés.",
        ],
      },
      {
        h2: "Quelles sont les obligations réglementaires ?",
        paragraphs: [
          "Le syndic inscrit à l'ordre du jour de l'assemblée générale la question de l'élaboration du PPPT. Une fois établi, le projet est présenté en assemblée générale, qui se prononce ensuite sur l'adoption de tout ou partie des travaux.",
          "Le PPPT est actualisé tous les dix ans. Le syndicat peut en être dispensé lorsqu'un diagnostic technique global (DTG) réalisé depuis moins de dix ans ne fait apparaître aucun besoin de travaux au cours des dix années qui suivent son élaboration.",
          "La personne qui établit le PPPT doit justifier des compétences fixées par le décret n° 2022-780 du 4 mai 2022.",
        ],
      },
      {
        h2: "Quelle est la différence entre le PPPT et le PPT ?",
        subsections: [
          { h3: "Le PPPT : l'étude technique", text: "C'est le document établi par le professionnel. Il dresse l'état du bâti, recense et chiffre les travaux et propose un ordre de priorité. C'est une proposition, pas une décision." },
          { h3: "Le PPT : le plan adopté", text: "Le plan pluriannuel de travaux est la partie du projet votée par l'assemblée générale. Les travaux adoptés sont intégrés au carnet d'entretien et le fonds de travaux est alimenté en conséquence." },
        ],
      },
      {
        h2: "Quels sont les avantages pour les copropriétaires et les syndics ?",
        bullets: [
          "Anticiper les dépenses et lisser les appels de fonds dans le temps.",
          "Éviter les travaux d'urgence, souvent plus coûteux.",
          "Disposer d'une base objective pour préparer et faciliter les votes en assemblée générale.",
          "Valoriser le patrimoine et rassurer les futurs acquéreurs.",
          "Intégrer la rénovation énergétique dans une stratégie cohérente avec le DPE collectif.",
        ],
      },
      {
        h2: "Comment se déroule notre intervention ?",
        subsections: [
          { h3: "1. Prise de contact et devis", text: "Nous recueillons les caractéristiques de la copropriété (nombre de lots, bâtiments, étages, mode de chauffage) pour établir un devis ferme." },
          { h3: "2. Analyse documentaire", text: "Étude des documents transmis par le syndic : règlement de copropriété, carnet d'entretien, diagnostics existants, historique des travaux." },
          { h3: "3. Visite de l'immeuble", text: "Examen visuel des parties communes et des éléments accessibles, avec relevés photographiques." },
          { h3: "4. Rédaction et restitution", text: "Remise du rapport au syndic et, sur demande, présentation au conseil syndical ou en assemblée générale." },
        ],
      },
      {
        h2: "Quels documents transmettre avant l'intervention ?",
        bullets: [
          "Règlement de copropriété et état descriptif de division.",
          "Carnet d'entretien de l'immeuble.",
          "Procès-verbaux des dernières assemblées générales.",
          "Diagnostics existants : DPE collectif ou audit énergétique, DTA amiante, DTG éventuel.",
          "Contrats d'entretien des équipements (chaufferie, ascenseur, VMC…).",
          "Factures et descriptifs des travaux réalisés ces dernières années.",
          "Plans de l'immeuble lorsqu'ils sont disponibles.",
        ],
      },
      {
        h2: "Que contient le rapport final ?",
        bullets: [
          "La liste des travaux nécessaires à la sauvegarde de l'immeuble, à la santé et à la sécurité des occupants.",
          "Les travaux d'économie d'énergie et de réduction des émissions de gaz à effet de serre.",
          "Une estimation sommaire du coût de chaque poste.",
          "Une hiérarchisation des travaux et une proposition d'échéancier sur dix ans.",
          "Une estimation du niveau de performance énergétique que les travaux permettent d'atteindre.",
          "Un reportage photographique des points relevés.",
        ],
      },
      {
        h2: "Comment sont estimés et hiérarchisés les travaux sur 10 ans ?",
        paragraphs: [
          "Chaque poste est classé selon son urgence : sécurité des personnes et conservation de l'ouvrage d'abord, puis maintien des équipements, puis amélioration énergétique. Les coûts sont estimés à partir de ratios et de prix de marché ; ils constituent un ordre de grandeur destiné à la planification et ne remplacent pas les devis d'entreprises.",
          "Le calendrier proposé tient compte des liens entre travaux (par exemple, isoler une toiture au moment de sa réfection) afin d'éviter de payer deux fois les mêmes installations de chantier.",
        ],
      },
      {
        h2: "Quel est le prix d'un PPPT ?",
        paragraphs: [
          "Nos PPPT démarrent à partir de 590 € TTC pour une copropriété de 2 à 5 lots principaux ; le pack DPE collectif + PPPT démarre à 890 € TTC, avec jusqu'à 690 € d'économie. La grille complète par nombre de lots figure ci-dessous. Ces tarifs sont indicatifs : le prix dépend du nombre de lots, de la surface, du nombre de bâtiments, de la complexité des équipements et des documents disponibles. Chaque demande fait l'objet d'un devis personnalisé et gratuit.",
        ],
      },
    ],
    inspected: {
      title: "Les éléments examinés lors de l'intervention",
      items: [
        "Façades et fissures",
        "Toitures et couvertures",
        "Caves et sous-sols",
        "Parties communes",
        "Structures et planchers accessibles",
        "Réseaux d'évacuation des eaux",
        "Ventilation",
        "Menuiseries",
        "Équipements collectifs",
        "Performance énergétique",
      ],
      disclaimer:
        "L'analyse repose notamment sur l'examen visuel des éléments accessibles le jour de la visite. Elle ne constitue pas une expertise structurelle approfondie : si un désordre le justifie, nous recommandons l'intervention d'un bureau d'études spécialisé.",
    },
  },

  dtg: {
    slug: "dtg",
    h1: "Diagnostic Technique Global (DTG) en Île-de-France",
    lead:
      "Le Diagnostic Technique Global dresse un état des lieux complet d'un immeuble en copropriété : état apparent, équipements communs, situation réglementaire du syndicat et travaux à prévoir. DIAG VERITAS réalise des DTG à Paris, en Seine-Saint-Denis et dans toute l'Île-de-France.",
    combo: false,
    sections: [
      {
        h2: "Définition du DTG",
        paragraphs: [
          "Le DTG est défini par les articles L731-1 et suivants du Code de la construction et de l'habitation, issus de la loi ALUR. Il a pour objet d'informer les copropriétaires sur la situation générale de l'immeuble et sur les travaux à envisager.",
        ],
        subsections: [
          { h3: "Analyse de l'état apparent du bâtiment", text: "Examen des parties communes : structure visible, façades, toiture, cages d'escalier, caves, réseaux apparents." },
          { h3: "Analyse des équipements communs", text: "Chauffage collectif, production d'eau chaude, ventilation, ascenseurs, colonnes et réseaux, éclairage des parties communes." },
          { h3: "Situation du syndicat au regard de ses obligations", text: "Vérification des obligations légales et réglementaires issues du CCH : diagnostics obligatoires, contrôles périodiques, sécurité des équipements." },
          { h3: "Améliorations techniques et patrimoniales envisageables", text: "Pistes d'amélioration de la gestion technique et patrimoniale de l'immeuble." },
          { h3: "Diagnostic de performance énergétique", text: "Le DTG intègre un DPE collectif ou un audit énergétique de l'immeuble." },
          { h3: "Estimation des travaux nécessaires", text: "Évaluation sommaire du coût et liste des travaux nécessaires à la conservation de l'immeuble, en précisant notamment ceux à réaliser dans les dix prochaines années." },
        ],
      },
      {
        h2: "Dans quels cas le DTG est-il obligatoire ?",
        subsections: [
          { h3: "DTG lors d'une mise en copropriété", text: "Toute mise en copropriété d'un immeuble construit depuis plus de dix ans doit être précédée d'un DTG (article L731-4 du CCH). C'est le cas, par exemple, lorsqu'un propriétaire divise un immeuble pour vendre les appartements séparément." },
          { h3: "DTG pour les copropriétés existantes", text: "Pour une copropriété existante, la réalisation d'un DTG n'est pas imposée de façon générale : le syndic inscrit la question à l'ordre du jour de l'assemblée générale, qui décide à la majorité de l'article 24. L'administration peut aussi le demander dans le cadre d'une procédure d'insalubrité ou de péril." },
        ],
      },
      {
        h2: "Différence entre DTG, PPPT et DPE collectif",
        bullets: [
          "DPE collectif : évalue uniquement la performance énergétique de l'immeuble.",
          "PPPT : liste, chiffre et hiérarchise les travaux sur dix ans ; obligatoire pour les copropriétés d'habitation de plus de 15 ans.",
          "DTG : document le plus large, qui couvre l'état technique, la situation réglementaire du syndicat, la performance énergétique et les travaux à prévoir. Un DTG de moins de dix ans ne faisant apparaître aucun besoin de travaux sur dix ans dispense du PPPT.",
        ],
      },
      {
        h2: "Durée de validité du DTG",
        paragraphs: [
          "Contrairement à une idée répandue, la loi ne fixe pas de durée de validité unique au DTG. Les dix ans correspondent à l'horizon d'évaluation des travaux, et non à une validité réglementaire du diagnostic. En pratique, il est recommandé de l'actualiser après des travaux importants ou lorsque l'état de l'immeuble évolue. Un DTG de moins de dix ans peut en outre dispenser du PPPT s'il ne fait apparaître aucun besoin de travaux.",
        ],
      },
      {
        h2: "Les bénéfices pour les syndics",
        bullets: [
          "Anticiper les dépenses.",
          "Identifier les dégradations visibles.",
          "Préserver le patrimoine immobilier.",
          "Faciliter les décisions en assemblée générale.",
          "Planifier les travaux nécessaires.",
        ],
      },
      {
        h2: "Déroulement de l'intervention",
        subsections: [
          { h3: "1. Recueil des informations", text: "Caractéristiques de l'immeuble et documents disponibles, pour un devis ferme." },
          { h3: "2. Visite technique", text: "Examen visuel des parties communes et des équipements accessibles, relevés pour le volet énergétique." },
          { h3: "3. Rapport et restitution", text: "Remise du rapport au syndic ; présentation possible en conseil syndical ou en assemblée générale." },
        ],
      },
      {
        h2: "Documents nécessaires",
        bullets: [
          "Règlement de copropriété et état descriptif de division (ou projet en cas de mise en copropriété).",
          "Carnet d'entretien et procès-verbaux d'assemblée générale.",
          "Diagnostics existants (DTA amiante, DPE, contrôles d'ascenseur, etc.).",
          "Contrats d'entretien et factures de travaux récents.",
          "Plans de l'immeuble si disponibles.",
        ],
      },
      {
        h2: "Tarifs et devis personnalisés",
        paragraphs: [
          "Nos DTG démarrent à partir de 990 € TTC. Le prix dépend de la taille de l'immeuble, du nombre de bâtiments, des équipements collectifs et du volet énergétique retenu. Le devis est gratuit et sans engagement.",
        ],
      },
    ],
  },

  "dpe-immeuble": {
    slug: "dpe-immeuble",
    h1: "DPE collectif et DPE immeuble en Île-de-France",
    lead:
      "Le DPE collectif — aussi appelé DPE immeuble ou DPE copropriété — mesure la performance énergétique d'un bâtiment d'habitation dans son ensemble. DIAG VERITAS le réalise avec une certification DPE avec mention, requise pour ce type de mission, à Paris et dans toute l'Île-de-France.",
    combo: true,
    sections: [
      {
        h2: "Qu'est-ce qu'un DPE collectif ?",
        paragraphs: [
          "Le DPE collectif évalue la consommation d'énergie et les émissions de gaz à effet de serre de l'ensemble d'un immeuble. Il attribue une étiquette énergie et une étiquette climat au bâtiment et propose des scénarios de travaux d'amélioration à l'échelle de la copropriété.",
        ],
      },
      {
        h2: "Quelles copropriétés sont concernées en 2026 ?",
        paragraphs: [
          "L'article L126-31 du CCH impose un DPE à tout bâtiment d'habitation collective dont le permis de construire a été déposé avant le 1er janvier 2013. Le calendrier est fixé par la loi Climat et Résilience :",
        ],
        bullets: [
          "Depuis le 1er janvier 2024 : copropriétés de plus de 200 lots.",
          "Depuis le 1er janvier 2025 : copropriétés de 51 à 200 lots.",
          "Depuis le 1er janvier 2026 : copropriétés de 50 lots au plus.",
        ],
      },
      {
        h2: "Différence entre DPE individuel et DPE collectif",
        paragraphs: [
          "Le DPE individuel porte sur un logement et reste exigé pour sa vente ou sa location. Le DPE collectif porte sur l'immeuble entier et sert à la planification des travaux de la copropriété, notamment au PPPT. Sous certaines conditions, un DPE de logement peut être établi à partir des données du DPE collectif.",
        ],
      },
      {
        h2: "DPE collectif pour les petites copropriétés",
        paragraphs: [
          "Les copropriétés de 50 lots au plus sont concernées depuis le 1er janvier 2026. Pour ces immeubles, très nombreux en petite couronne, réaliser le DPE collectif en même temps que le PPPT permet de mutualiser la visite et de réduire le coût global.",
        ],
      },
      {
        h2: "Méthode de calcul et relevés techniques",
        paragraphs: [
          "Le DPE collectif est établi selon la méthode réglementaire 3CL-DPE 2021. Il s'appuie sur des relevés effectués sur place et sur les documents fournis par le syndic.",
        ],
        subsections: [
          { h3: "Analyse du chauffage collectif ou individuel", text: "Type de générateur, énergie, régulation, distribution et émission ; relevé de la chaufferie le cas échéant." },
          { h3: "Analyse de l'isolation du bâtiment", text: "Murs, planchers bas, toiture ou combles, menuiseries et ponts thermiques identifiables." },
          { h3: "Analyse de la ventilation et de l'eau chaude sanitaire", text: "Système de ventilation (naturelle, VMC) et mode de production de l'eau chaude, collectif ou individuel." },
          { h3: "Visite et échantillonnage des logements", text: "Les logements visités sont sélectionnés selon les règles d'échantillonnage fixées par la réglementation applicable, en plus des parties communes." },
        ],
      },
      {
        h2: "Recommandations d'amélioration énergétique",
        paragraphs: [
          "Le rapport présente des travaux d'amélioration hiérarchisés, avec une estimation de leur coût et du gain attendu. Ces recommandations alimentent directement le volet énergétique du PPPT.",
        ],
      },
      {
        h2: "Documents nécessaires avant intervention",
        bullets: [
          "Date du permis de construire et descriptif de l'immeuble.",
          "Nombre de lots, de bâtiments et d'étages.",
          "Factures ou relevés de consommation d'énergie des parties communes et du chauffage collectif.",
          "Contrats d'entretien de la chaufferie et de la ventilation.",
          "Descriptifs et factures des travaux d'isolation ou de remplacement de menuiseries.",
        ],
      },
      {
        h2: "Durée de validité et exceptions",
        paragraphs: [
          "Le DPE collectif est renouvelé ou mis à jour tous les dix ans. Il n'a pas à être renouvelé lorsqu'un DPE réalisé après le 1er juillet 2021 classe le bâtiment en A, B ou C. Un DPE à refaire peut aussi être nécessaire après des travaux modifiant sensiblement la performance énergétique.",
        ],
      },
      {
        h2: "Prix d'un DPE collectif",
        paragraphs: [
          "Nos DPE collectifs démarrent à partir de 450 € TTC pour une copropriété de 2 à 5 lots principaux ; le pack DPE collectif + PPPT démarre à 890 € TTC, avec jusqu'à 690 € d'économie. La grille complète par nombre de lots figure ci-dessous. Ces tarifs sont indicatifs : le prix dépend du nombre de lots et de bâtiments, de la surface, du mode de chauffage et du nombre de logements à visiter. Devis gratuit et personnalisé.",
        ],
      },
    ],
  },
};

export function coproPage(slug: string): CoproPage | undefined {
  return (COPRO_PAGES as Record<string, CoproPage>)[slug];
}

/** Valeurs proposées pour l'année de construction dans le formulaire de devis. */
export const CONSTRUCTION_PERIODS = [
  "Avant 1949",
  "De 1949 à 1974",
  "De 1975 à 1988",
  "De 1989 au 30 juin 1997",
  "Du 1er juillet 1997 à 2000",
  "De 2001 à 2012",
  "De 2013 à 2020",
  "À partir de 2021",
  "Année inconnue",
] as const;
