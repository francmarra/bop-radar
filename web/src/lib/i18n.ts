/* EN/PT strings. `pt` has to match the shape of `en`, so a missing one is a type error. Wording follows site/js/i18n.js. */
import type { ErrorInfo } from "../api/errors";
import type { SetCode } from "../api/queries";

export type Lang = "en" | "pt";

const list = (names: string[], and: string) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${and} ${names.at(-1)}`);

const en = {
  title: "Compare cars",
  lead: "Pick 2 to 4 cars to see their BoP side by side, at any version, and their race pace now.",
  loading: "Loading…",
  loadingCompare: "Loading comparison",
  loadingHistory: "Loading PP history",
  loadError: "We couldn't load the data. Check your connection and try again.",
  apiDown: (url: string) => `Could not reach the API (${url}). Is \`docker compose up\` running in api/?`,
  generic: "Something went wrong.",
  retry: "Try again",
  error: (e: ErrorInfo) =>
    e.code === "unknown_cars"
      ? `Car not found: ${e.cars.join(", ")}. Remove it or pick another one.`
      : e.code === "no_entry"
        ? `BoP ${e.version} has no values for ${list(e.cars, "and")}.`
        : "These cars never shared a BoP version, so there is nothing to compare. Try cars of the same class.",
  useLatest: "Show the latest version they share",

  search: "Search cars",
  searchPh: "e.g. Ferrari 296",
  results: "Search results",
  noResults: (q: string) => `No car found for «${q}». Try just the maker, e.g. «Ferrari».`,
  remove: (name: string) => `Remove ${name}`,
  max: "Maximum 4 cars",
  trackType: "Track type",
  sets: { h: "Fast", m: "Medium", l: "Slow" } as Record<SetCode, string>,
  setTracks: { h: "fast tracks", m: "medium tracks", l: "slow tracks" } as Record<SetCode, string>,
  version: "Version",
  latest: (v?: string) => (v ? `Latest (${v})` : "Latest"),
  latestShared: (v: string) => `Latest they share (${v})`,

  topTitle: "Or start with the best three of a class",
  topLead: (set: string) => `On ${set}, with the current BoP.`,
  rivalsTitle: (name: string) => `Add a rival for the ${name}`,
  rivalsLead: (cls: string, set: string) => `The cars closest to it in the ${cls} ranking on ${set}.`,
  add: "Add",

  caption: (v: string, set: string) => `BoP ${v}, ${set}`,
  best: "best",
  secPace: "Race pace now",
  secBop: "BoP",
  secTraits: "Strengths and weaknesses",
  position: "Class position",
  of: (n: number) => `of ${n}`,
  level: "Level",
  levels: { S: "S: among the best", A: "A: strong", B: "B: average", C: "C: weaker" } as Record<string, string>,
  basis: "Based on",
  real: (n?: number, old?: number) =>
    n === undefined ? "Real pace" : `Real pace, ${n} ${n === 1 ? "track" : "tracks"}${old ? ` (${old === n ? (n === 1 ? "on" : "all on") : `${old} on`} an older BoP)` : ""}`,
  estimate: "Estimate",
  pp: "PP",
  power: "Power (PS)",
  torque: "Torque (kgfm)",
  weight: "Weight (kg)",
  psPerT: "PS/t",
  balance: "Balance F:R",
  ppRank: "Position on PP",
  ppLevel: "Level on PP",
  strengths: "Strengths",
  weaknesses: "Weaknesses",
  none: "Nothing stands out",
  tyres: "Tyre wear (estimate)",
  fuel: "Fuel use (estimate)",
  amounts: { low: "Low", medium: "Medium", high: "High" } as Record<string, string>,
  traits: {} as Record<string, string>,

  starNote: "★ is the best value in the row.",
  paceNote: "Class position comes from real Daily Race lap times when the car has enough races, otherwise from our estimate.",
  paceOld: "Race pace is only shown for the current BoP.",
  newer: (names: string[], v: string) =>
    `${list(names, "and")} ${names.length === 1 ? "has" : "have"} a newer BoP than ${v}, so ${names.length === 1 ? "its" : "their"} current race pace isn't shown here.`,
  classes: "These cars are from different classes. Each position is within the car's own class, so don't compare one with another.",
  glossary: "What PP, PS/t and level mean",

  chartTitle: "PP by game version",
  chartAlt: (names: string[]) => `PP by version for ${names.join(", ")}`,
  chartAt: (v: string) => `BoP ${v}`,

  skip: "Skip to content",
  navMain: "Main",
  nav: { week: "This week", ranking: "Rankings", tracks: "Tracks", updates: "BoP", drag: "Drag race", meta: "Meta" },
  settings: "Settings",
  theme: "Switch light/dark theme",
  language: "Language",
  help: "Help",
  footEstimates: "Tyre wear & fuel are estimates",
  unofficial: "Not affiliated with Polyphony Digital",
  imgCredit: "Car images © Polyphony Digital Inc. / Sony Interactive Entertainment",
};

export type Dict = typeof en;

const pt: Dict = {
  title: "Comparar carros",
  lead: "Escolhe 2 a 4 carros para veres a BoP deles lado a lado, em qualquer versão, e o ritmo de corrida atual.",
  loading: "A carregar…",
  loadingCompare: "A carregar a comparação",
  loadingHistory: "A carregar o histórico de PP",
  loadError: "Não foi possível carregar os dados. Verifica a ligação e tenta outra vez.",
  apiDown: (url) => `Não foi possível chegar à API (${url}). Tens o \`docker compose up\` a correr em api/?`,
  generic: "Algo correu mal.",
  retry: "Tentar outra vez",
  error: (e) =>
    e.code === "unknown_cars"
      ? `Carro não encontrado: ${e.cars.join(", ")}. Retira-o ou escolhe outro.`
      : e.code === "no_entry"
        ? `A BoP ${e.version} não tem valores para ${list(e.cars, "e")}.`
        : "Estes carros nunca partilharam uma versão da BoP, por isso não há nada para comparar. Experimenta carros da mesma classe.",
  useLatest: "Ver a versão mais recente em comum",

  search: "Procurar carros",
  searchPh: "por ex. Ferrari 296",
  results: "Resultados da pesquisa",
  noResults: (q) => `Nenhum carro encontrado para «${q}». Experimenta só a marca, por ex. «Ferrari».`,
  remove: (name) => `Retirar ${name}`,
  max: "Máximo de 4 carros",
  trackType: "Tipo de pista",
  sets: { h: "Rápidas", m: "Médias", l: "Lentas" },
  setTracks: { h: "pistas rápidas", m: "pistas médias", l: "pistas lentas" },
  version: "Versão",
  latest: (v) => (v ? `Mais recente (${v})` : "Mais recente"),
  latestShared: (v) => `Última em comum (${v})`,

  topTitle: "Ou começa com os três melhores de uma classe",
  topLead: (set) => `Em ${set}, com a BoP atual.`,
  rivalsTitle: (name) => `Junta um rival do ${name}`,
  rivalsLead: (cls, set) => `Os carros mais próximos dele no ranking ${cls} em ${set}.`,
  add: "Juntar",

  caption: (v, set) => `BoP ${v}, ${set}`,
  best: "melhor",
  secPace: "Ritmo de corrida atual",
  secBop: "BoP",
  secTraits: "Pontos fortes e fracos",
  position: "Posição na classe",
  of: (n) => `de ${n}`,
  level: "Nível",
  levels: { S: "S: dos melhores", A: "A: forte", B: "B: médio", C: "C: mais fraco" },
  basis: "Com base em",
  real: (n, old) =>
    n === undefined ? "Ritmo real" : `Ritmo real, ${n} ${n === 1 ? "pista" : "pistas"}${old ? ` (${old === n ? (n === 1 ? "com" : "todas com") : `${old} com`} BoP antiga)` : ""}`,
  estimate: "Estimativa",
  pp: "PP",
  power: "Potência (PS)",
  torque: "Binário (kgfm)",
  weight: "Peso (kg)",
  psPerT: "PS/t",
  balance: "Distribuição F:T",
  ppRank: "Posição em PP",
  ppLevel: "Nível em PP",
  strengths: "Pontos fortes",
  weaknesses: "Pontos fracos",
  none: "Nada se destaca",
  tyres: "Desgaste (estimativa)",
  fuel: "Consumo (estimativa)",
  amounts: { low: "Baixo", medium: "Médio", high: "Alto" },
  traits: {
    "straight-line speed": "velocidade em reta",
    acceleration: "aceleração",
    "low-speed cornering": "curvas lentas",
    "high-speed cornering": "curvas rápidas",
  },

  starNote: "★ é o melhor valor da linha.",
  paceNote: "A posição na classe vem dos tempos reais das Daily Races quando o carro tem corridas suficientes, senão da nossa estimativa.",
  paceOld: "O ritmo de corrida só aparece na BoP atual.",
  newer: (names, v) =>
    `${list(names, "e")} já ${names.length === 1 ? "tem" : "têm"} uma BoP mais recente do que a ${v}, por isso o ritmo de corrida atual não aparece aqui.`,
  classes: "Estes carros são de classes diferentes. Cada posição é dentro da classe do próprio carro, por isso não as compares entre si.",
  glossary: "O que são PP, PS/t e nível",

  chartTitle: "PP por versão do jogo",
  chartAlt: (names) => `PP por versão: ${names.join(", ")}`,
  chartAt: (v) => `BoP ${v}`,

  skip: "Saltar para o conteúdo",
  navMain: "Principal",
  nav: { week: "Esta semana", ranking: "Rankings", tracks: "Pistas", updates: "BoP", drag: "Arranque", meta: "Meta" },
  settings: "Definições",
  theme: "Mudar tema claro/escuro",
  language: "Idioma",
  help: "Ajuda",
  footEstimates: "Desgaste de pneus e consumo são estimativas",
  unofficial: "Sem ligação à Polyphony Digital",
  imgCredit: "Imagens dos carros © Polyphony Digital Inc. / Sony Interactive Entertainment",
};

export const DICTS: Record<Lang, Dict> = { en, pt };

/** Fixed decimals, with a decimal comma in Portuguese; a dash when there is no number. */
export function num(v: number | null | undefined, digits: number, lang: Lang): string {
  if (typeof v !== "number") return "—";
  const s = v.toFixed(digits);
  return lang === "pt" ? s.replace(".", ",") : s;
}
