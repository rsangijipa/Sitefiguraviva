import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react";
import { Orbit, BookOpen, Boxes, Circle, Fingerprint, Flame, Hand, Leaf, Lightbulb, Mail, MessageCircle, PenLine, Sprout, TreePine, Users, Waves, Wind } from "lucide-react";

export type ResourceCategory = "APRENDER" | "EXPERIMENTAR" | "PERCEBER" | "PAUSAR";
export type ResourceStatus = "available" | "coming-soon";
export type ResourceVisibility = "published" | "hidden" | "draft";
export interface ResourceSection { id: string; label: string; icon?: ComponentType<LucideProps> }
export interface ResourceDefinition {
  slug: string; title: string; description: string; category: ResourceCategory;
  register: "institucional" | "confluencia"; access: "public" | "formation";
  visibility: ResourceVisibility; duration: string; icon: ComponentType<LucideProps>;
  status: ResourceStatus; privacy: "none" | "private"; persistence: "none" | "optional";
  modes: readonly string[]; concepts: readonly string[]; sections?: ResourceSection[];
}
type Entry = Omit<ResourceDefinition, "register" | "status" | "privacy" | "persistence" | "concepts"> & { saves?: boolean };
const entry = ({ saves = false, ...resource }: Entry): ResourceDefinition => ({
  ...resource, register: resource.category === "APRENDER" ? "institucional" : "confluencia",
  status: resource.visibility === "hidden" ? "coming-soon" : "available",
  privacy: saves ? "private" : "none", persistence: saves ? "optional" : "none", concepts: [],
});
// Resource visibility does not approve content. Only signed published editorial
// versions are loaded by the server; no legacy default content is published.
export const resourceCatalog: ResourceDefinition[] = [
  entry({ slug: "cartas-gestalticas", title: "Cartas Gestálticas", description: "Explore conceitos e relações do acervo revisado.", category: "APRENDER", access: "public", visibility: "published", duration: "5–10 min", icon: BookOpen, modes: ["explorar", "revisar", "copa", "relacoes"], saves: true }),
  entry({ slug: "figura-e-fundo", title: "Figura e Fundo", description: "Observe o que aparece como figura para você.", category: "APRENDER", access: "public", visibility: "published", duration: "3–8 min", icon: Circle, modes: ["perceptivo", "clinico", "sessao"] }),
  entry({ slug: "ciclo-do-contato", title: "Ciclo do Contato", description: "Percorra modelos e situações de estudo.", category: "APRENDER", access: "formation", visibility: "published", duration: "5–10 min", icon: BookOpen, modes: ["guiado", "explorar", "aplicar"], saves: true }),
  entry({ slug: "fronteiras-de-contato", title: "Fronteiras de Contato", description: "Explore vinhetas e hipóteses de leitura.", category: "APRENDER", access: "formation", visibility: "published", duration: "5–10 min", icon: BookOpen, modes: ["vinhetas"], saves: true }),
  entry({ slug: "casoteca", title: "Casoteca", description: "Estude situações fictícias e compare leituras.", category: "APRENDER", access: "formation", visibility: "published", duration: "3–15 min", icon: BookOpen, modes: ["microcaso", "caso-longo"], saves: true }),
  entry({ slug: "instrumentos-em-estudo", title: "Instrumentos em Estudo", description: "Acervo reservado à decisão da coordenação.", category: "APRENDER", access: "formation", visibility: "hidden", duration: "livre", icon: BookOpen, modes: [] }),
  entry({ slug: "polaridades-e-cadeiras", title: "Polaridades e Cadeiras", description: "Nomeie dois lados e experimente escutá-los.", category: "EXPERIMENTAR", access: "formation", visibility: "published", duration: "5–10 min", icon: MessageCircle, modes: ["escala", "dialogo"], saves: true }),
  entry({ slug: "chegada", title: "Chegada", description: "Escolha como perceber sua chegada agora.", category: "PERCEBER", access: "public", visibility: "published", duration: "1–6 min", icon: PenLine, modes: ["breve", "completa"], saves: true }),
  entry({ slug: "mapa-do-corpo", title: "Mapa do Corpo", description: "Localize sensações, sem precisar interpretá-las.", category: "PERCEBER", access: "public", visibility: "published", duration: "2–8 min", icon: Fingerprint, modes: ["mapear", "percorrer"], saves: true }),
  entry({ slug: "roda-das-emocoes", title: "Roda das Emoções", description: "Encontre palavras para o que você percebe.", category: "PERCEBER", access: "public", visibility: "published", duration: "2–5 min", icon: Circle, modes: ["roda", "lista"], saves: true }),
  entry({ slug: "necessidades-agora", title: "Necessidades Agora", description: "Reconheça necessidades presentes no seu tempo.", category: "PERCEBER", access: "public", visibility: "published", duration: "3–5 min", icon: Lightbulb, modes: ["perceber"], saves: true }),
  entry({ slug: "paisagem-de-pensamentos", title: "Paisagem de Pensamentos", description: "Pouse uma escrita ou acompanhe sua passagem.", category: "PERCEBER", access: "public", visibility: "published", duration: "2–5 min", icon: Leaf, modes: ["jardim", "rio"], saves: true }),
  entry({ slug: "sons-para-awareness", title: "Sons para Awareness", description: "Explore o entorno com ou sem áudio.", category: "PERCEBER", access: "public", visibility: "published", duration: "2–5 min", icon: Wind, modes: ["escutar", "texto"], saves: true }),
  entry({ slug: "sala-de-pausa", title: "Sala de Pausa", description: "Escolha uma pausa que caiba neste momento.", category: "PAUSAR", access: "public", visibility: "published", duration: "livre", icon: Wind, modes: ["respirar", "observar", "pelos-sentidos", "ouvir", "movimentar", "desacelerar"], saves: true }),
  entry({ slug: "igarape", title: "Igarapé", description: "Toque a água e acompanhe suas ondulações.", category: "PAUSAR", access: "public", visibility: "published", duration: "livre", icon: Waves, modes: ["agua", "estatico"] }),
  entry({ slug: "caixa-de-areia", title: "Caixa de Areia", description: "Monte uma cena com miniaturas e areia e descreva o que você percebe nela.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: Boxes, modes: ["caixa"] }),
  entry({ slug: "jardim-dos-ciclos", title: "Jardim dos Ciclos", description: "Plante, cuide e observe a passagem do tempo em um jardim 3D.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: Sprout, modes: ["jardim"] }),
  entry({ slug: "lago-3d", title: "Lago 3D", description: "Reflexos, peixes e afirmações para olhar para si com gentileza.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: Waves, modes: ["lago"] }),
  entry({ slug: "casa-da-arvore", title: "Casa da Árvore das Emoções", description: "Escolha um sentir e observe a luz, o vento e o céu da clareira mudarem.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: TreePine, modes: ["clareira"] }),
  entry({ slug: "atelie-do-gesto-lento", title: "Ateliê do Gesto Lento", description: "Modele, alise e marque um vaso de argila, sem pressa e sem modelo certo.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: Hand, modes: ["torno"] }),
  entry({ slug: "santuario-zen", title: "Santuário Zen", description: "Velas, incenso e tigela tibetana em uma sala de meditação ao entardecer.", category: "PAUSAR", access: "public", visibility: "published", duration: "livre", icon: Flame, modes: ["santuario"] }),
  entry({ slug: "correio-das-palavras-nao-ditas", title: "Correio das Palavras Não Ditas", description: "Escreva, desenhe ou grave uma carta e decida o que fazer com ela.", category: "EXPERIMENTAR", access: "public", visibility: "published", duration: "livre", icon: Mail, modes: ["correio"] }),
  entry({ slug: "laboratorio-fenomenologico", title: "Laboratório Fenomenológico", description: "Explore descrição e leitura de trechos revisados.", category: "APRENDER", access: "formation", visibility: "draft", duration: "8–12 min", icon: BookOpen, modes: ["laboratorio"], saves: true }),
  entry({ slug: "atelie-do-experimento", title: "Ateliê do Experimento", description: "Construa uma proposta a partir de um microcaso.", category: "APRENDER", access: "formation", visibility: "draft", duration: "10–15 min", icon: BookOpen, modes: ["atelie"], saves: true }),
  entry({ slug: "escuta-dialogica", title: "Escuta Dialógica", description: "Escreva uma resposta e compare possibilidades.", category: "APRENDER", access: "formation", visibility: "draft", duration: "5–10 min", icon: MessageCircle, modes: ["escuta"], saves: true }),
];
/** Ambientes em 3D: ficam fora da lista principal e reunidos na página própria. */
export const IMMERSIVE_3D_PATH = "/recursos/ambientes-3d";
const IMMERSIVE_3D_SLUGS: readonly string[] = ["caixa-de-areia", "jardim-dos-ciclos", "lago-3d", "casa-da-arvore", "atelie-do-gesto-lento", "santuario-zen", "correio-das-palavras-nao-ditas", "igarape"];
export function is3dResource(resource: Pick<ResourceDefinition, "slug">): boolean { return IMMERSIVE_3D_SLUGS.includes(resource.slug); }
export interface ResourceDestination { slug: string; mode?: string }
export const resourceAliases: Record<string, ResourceDestination> = {
  "intensidade-agora": { slug: "chegada", mode: "breve" }, "check-in": { slug: "chegada", mode: "completa" },
  "diario-aqui-e-agora": { slug: "chegada", mode: "completa" },
  "body-map": { slug: "mapa-do-corpo", mode: "mapear" }, "mapa-corporal": { slug: "mapa-do-corpo", mode: "mapear" },
  somascan: { slug: "mapa-do-corpo", mode: "percorrer" }, "soma-scan": { slug: "mapa-do-corpo", mode: "percorrer" },
  "duas-cadeiras": { slug: "polaridades-e-cadeiras", mode: "dialogo" }, polaridades: { slug: "polaridades-e-cadeiras", mode: "escala" },
  "banco-de-microcasos": { slug: "casoteca", mode: "microcaso" }, "caso-clinico": { slug: "casoteca", mode: "caso-longo" },
  casoclinicointerativo: { slug: "casoteca", mode: "caso-longo" },
  breathing: { slug: "sala-de-pausa", mode: "respirar" }, respiracao: { slug: "sala-de-pausa", mode: "respirar" },
  "grounding-54321": { slug: "sala-de-pausa", mode: "pelos-sentidos" },
  "rio-dos-pensamentos": { slug: "paisagem-de-pensamentos", mode: "rio" }, "rios-dos-pensamentos": { slug: "paisagem-de-pensamentos", mode: "rio" },
  "jardim-de-pensamentos": { slug: "paisagem-de-pensamentos", mode: "jardim" },
  "emotion-tree": { slug: "cartas-gestalticas", mode: "copa" }, "arvore-das-emocoes": { slug: "cartas-gestalticas", mode: "copa" },
  "arvore-da-awareness": { slug: "cartas-gestalticas", mode: "copa" }, lago: { slug: "igarape", mode: "agua" },
  "territorio-dos-vinculos": { slug: "caixa-de-areia" }, EmotionWheel: { slug: "roda-das-emocoes" }, ciclodocontato: { slug: "ciclo-do-contato" },
};
export function resolveResourceDestination(slug: string, mode?: string): ResourceDestination {
  const alias = Object.prototype.hasOwnProperty.call(resourceAliases, slug) ? resourceAliases[slug] : { slug };
  const resource = resourceCatalog.find(item => item.slug === alias.slug);
  const selected = mode ?? alias.mode;
  return { slug: alias.slug, ...(selected && resource?.modes.includes(selected) ? { mode: selected } : {}) };
}
export function resolveResourceSlug(slug: string): string { return resolveResourceDestination(slug).slug; }
export function resourceHref(resource: ResourceDefinition, mode?: string): string {
  const path = `${resource.access === "public" ? "/recursos" : "/portal/recursos"}/${resource.slug}`;
  return mode && resource.modes.includes(mode) ? `${path}?modo=${encodeURIComponent(mode)}` : path;
}
const modeLabels: Record<string, string> = {
  clinico: "Clínico", sessao: "Sessão", relacoes: "Relações", dialogo: "Diálogo", agua: "Água",
  estatico: "Estático", laboratorio: "Laboratório", atelie: "Ateliê",
};
/** Rótulo legível de um modo: os slugs não carregam acentos nem espaços. */
export function modeLabel(mode: string): string {
  const label = modeLabels[mode] ?? mode.replaceAll("-", " ");
  return label.charAt(0).toLocaleUpperCase("pt-BR") + label.slice(1);
}
const MODE_DESCRIPTIONS: Record<string,Record<string,string>> = {
  "cartas-gestalticas": {
    explorar: "Percorra os baralhos, vire cartas e aprofunde um conceito. 5–10 min.",
    revisar: "Revisite as cartas marcadas para rever nesta experiência. 5–10 min.",
    copa: "Escolha uma folha e descubra uma carta ao acaso. 5–10 min.",
    relacoes: "Siga as conexões entre os conceitos do acervo. 5–10 min.",
  },
  "figura-e-fundo": {
    perceptivo: "Observe imagens e perceba o que se destaca para você. 3–8 min.",
    clinico: "Explore uma situação fictícia a partir de diferentes necessidades. 3–8 min.",
    sessao: "Leia trechos de uma sessão fictícia e marque figura e fundo. 3–8 min.",
  },
};
export function modeDescription(slug:string,mode:string):string {
  return MODE_DESCRIPTIONS[slug]?.[mode] ?? "";
}
export function isPublicResource(resource: ResourceDefinition): boolean { return resource.access === "public" && resource.visibility === "published"; }
