// Lightweight study metadata shared by the picker (renders immediately) and the
// 3D scene modules (loaded later). No three.js dependency here.
export const STUDY_META = [
  {
    id: "tsa",
    category: "in-person",
    tabName: "Pure Coordination Task",
    studyTitle: "Two- and three-year-olds coordinate decisions in dyads and triads",
    studyHref: "../studies/tsa/",
    dataHref: "../studies/tsa/data/"
  },
  {
    id: "epistemic-uncertainty",
    category: "in-person",
    tabName: "Epistemic vs. Physical Uncertainty",
    studyTitle: "No developmental differences in preferences for epistemic versus physical uncertainty across three diverse cultures",
    studyHref: "../studies/epistemic-uncertainty/",
    dataHref: "../studies/epistemic-uncertainty/data/"
  },
  {
    id: "trustworthiness-generosity",
    category: "in-person",
    tabName: "Trust Apparatus",
    studyTitle: "Trustworthiness is distinct from generosity in children",
    studyHref: "../studies/trustworthiness-generosity/",
    dataHref: "../studies/trustworthiness-generosity/data/"
  },
  {
    id: "inequity-aversion",
    category: "in-person",
    tabName: "Inequity Game",
    studyTitle: "Computational signatures of inequity aversion in children across seven societies",
    studyHref: "../studies/inequity-aversion/",
    dataHref: "../studies/inequity-aversion/data/"
  },
  {
    id: "cooperative-behaviors",
    category: "in-person",
    tabName: "Cooperation Task Battery",
    studyTitle: "The emergence of cooperative behaviors, norms, and strategies across five diverse societies",
    studyHref: "../studies/cooperative-behaviors/",
    dataHref: "../studies/cooperative-behaviors/data/"
  },
  {
    id: "accidental-harms",
    category: "in-person",
    tabName: "Forgiveness Task",
    studyTitle: "Children are more forgiving of accidental harms across development",
    studyHref: "../studies/accidental-harms/",
    dataHref: "../studies/accidental-harms/data/"
  },
  {
    id: "risk-time-preferences",
    category: "in-person",
    tabName: "Marble-Draw Risk & Intertemporal Choice",
    studyTitle: "The developmental origins of risk and time preferences across diverse societies",
    studyHref: "../studies/risk-time-preferences/",
    dataHref: "../studies/risk-time-preferences/data/"
  },
  {
    id: "subjective-social-status",
    category: "in-person",
    tabName: "MacArthur Ladder",
    studyTitle: "Measuring subjective social status in children of diverse societies",
    studyHref: "../studies/subjective-social-status/",
    dataHref: "../studies/subjective-social-status/data/"
  },
  {
    id: "peers-double-edged-sword",
    category: "in-person",
    tabName: "Novel Toy Exploration",
    studyTitle: "Do peers wield the double-edged sword of pedagogy?",
    studyHref: "../studies/peers-double-edged-sword/",
    dataHref: "../studies/peers-double-edged-sword/"
  },
  {
    id: "search",
    category: "online",
    tabName: "Volcano Escape Game",
    studyTitle: "Goals shape children's explore-exploit tendencies",
    studyHref: "../studies/search/",
    dataHref: "../studies/search/",
    thumbSrc: "./assets/search/thumb.jpg"
  }
];

export const STUDY_META_BY_ID = STUDY_META.reduce(function (acc, meta) {
  acc[meta.id] = meta;
  return acc;
}, {});

export const STUDY_CATEGORIES = [
  { id: "in-person", label: "In-person tasks" },
  { id: "online", label: "Online tasks" }
];

export const DEFAULT_STUDY_ID = "tsa";
