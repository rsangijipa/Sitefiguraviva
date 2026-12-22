/**
 * Ambientes HTML autônomos, servidos de `public/ambientes-html/`.
 *
 * Para trocar um ambiente, substitua o arquivo `.html` na pasta pública
 * (mesmo nome). Para pôr a capa do card, salve a imagem em
 * `public/brand/recursos/ambientes-html/<slug>.webp` (16:9, ~1280×720);
 * enquanto ela não existir, o card mostra um fundo ilustrado no lugar.
 */
export interface StandaloneEnvironment {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  /** Arquivo em public/ambientes-html/ */
  file: string;
  /** Capa do card (pode ainda não existir). */
  cover: string;
  /** Cores do fundo provisório da capa. */
  tint: [string, string];
}

export const STANDALONE_ENV_DIR = "/ambientes-html";
export const STANDALONE_ENV_PATH = "/recursos/ambientes-html";
export const CORREIO_ENVIRONMENT_SLUG = "correio-das-palavras-nao-ditas";
export const kitchenEnvironment = {
  slug: "cozinha-das-descobertas",
  title: "Cozinha das Descobertas",
  tagline: "Receitas interativas",
  description: "Explore a cozinha 3D e siga as etapas para preparar uma sopa ou uma salada.",
  file: "cozinha-das-descobertas.html",
  cover: "/brand/recursos/ambientes-3d/cozinha.webp",
  tint: ["#765339", "#d9b469"],
} satisfies StandaloneEnvironment;
const COVER_DIR = "/brand/recursos/ambientes-html";

const env = (item: Omit<StandaloneEnvironment, "cover">): StandaloneEnvironment => ({ ...item, cover: `${COVER_DIR}/${item.slug}.webp` });

export const standaloneEnvironments: readonly StandaloneEnvironment[] = [
  kitchenEnvironment,
  env({
    slug: "casa-da-arvore-das-emocoes",
    title: "Casa da Árvore das Emoções",
    tagline: "Morada do sentir",
    description: "Escolha um sentir e observe a luz, o vento e o céu da clareira mudarem com você.",
    file: "casa-da-arvore-das-emocoes.html",
    tint: ["#3f6b57", "#d9b98a"],
  }),
  env({
    slug: "atelie-do-gesto-lento",
    title: "Ateliê do Gesto Lento",
    tagline: "Oficina de cerâmica e presença",
    description: "Modele, alise e marque um vaso de argila no torno, sem pressa e sem modelo certo.",
    file: "atelie-do-gesto-lento.html",
    tint: ["#5a3b28", "#c98f62"],
  }),
  env({
    slug: CORREIO_ENVIRONMENT_SLUG,
    title: "Correio das Palavras Não Ditas",
    tagline: "Agência postal do que ficou guardado",
    description: "Escreva, desenhe ou grave uma carta e decida, com calma, o que fazer com ela.",
    file: "correio-das-palavras-nao-ditas.html",
    tint: ["#4b3a2a", "#d8b46a"],
  }),
  env({
    slug: "lago-3d-interativo",
    title: "Lago 3D Interativo",
    tagline: "Reflexos, peixes e autoestima",
    description: "Reflexos, peixes e afirmações para olhar para si com gentileza, no ritmo da água.",
    file: "lago-3d-interativo.html",
    tint: ["#1f4f63", "#8cc0c4"],
  }),
];

export const findStandaloneEnvironment = (slug: string) => standaloneEnvironments.find(item => item.slug === slug);
export const standaloneEnvironmentHref = (item: Pick<StandaloneEnvironment, "slug">) => `${STANDALONE_ENV_PATH}/${item.slug}`;
export const standaloneEnvironmentSrc = (item: StandaloneEnvironment) => `${STANDALONE_ENV_DIR}/${item.file}`;
