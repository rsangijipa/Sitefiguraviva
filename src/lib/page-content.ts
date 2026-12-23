/**
 * Textos e imagens editáveis em Configurações. O que não for salvo usa o padrão
 * daqui, então o site continua igual até alguém editar.
 */
export type PageTextField = {
  key: string;
  label: string;
  multiline?: boolean;
  value: string;
};

const hero = (title: string, description: string): PageTextField[] => [
  { key: "heroTitle", label: "Título do topo", value: title },
  {
    key: "heroDescription",
    label: "Texto do topo",
    multiline: true,
    value: description,
  },
];
const block = (
  key: string,
  label: string,
  title: string,
  text: string,
): PageTextField[] => [
  { key: `${key}Title`, label: `${label}: título`, value: title },
  { key: `${key}Text`, label: `${label}: texto`, multiline: true, value: text },
];

export const TEXT_PAGES = [
  {
    id: "instituto",
    label: "Instituto: demais seções",
    path: "/instituto",
    fields: [
      ...block(
        "campo",
        "De onde formamos",
        "Um campo de formação a partir de Rondônia.",
        "Formamos a partir do Norte do país — não como recorte geográfico, mas como lugar de escuta. O território molda o que ensinamos: os modos de viver, cuidar e se relacionar que aqui se apresentam não cabem em modelos importados. Rigor clínico e enraizamento territorial caminham juntos.",
      ),
      ...block(
        "encontro",
        "Fundamento 1",
        "Encontro",
        "Cuidado ético, escuta e relação como fundamentos.",
      ),
      ...block(
        "rigor",
        "Fundamento 2",
        "Rigor",
        "Formações que aproximam teoria, experiência e prática clínica.",
      ),
      ...block(
        "territorio",
        "Fundamento 3",
        "Território",
        "Uma presença viva na Amazônia e nos diferentes modos de existir.",
      ),
      ...block(
        "marco1",
        "Linha do tempo 2022",
        "Fundação do Instituto",
        "Nasce o Figura Viva, a partir de uma prática clínica já consolidada em Rondônia.",
      ),
      ...block(
        "marco2",
        "Linha do tempo 2023",
        "Primeiras formações abertas",
        "O que era supervisão e grupo de estudo se torna formação estruturada, aberta à região.",
      ),
      ...block(
        "marco3",
        "Linha do tempo 2024",
        "Expansão do campo de atuação",
        "Novos ciclos, parcerias e turmas ampliam o alcance do trabalho pelo Norte do país.",
      ),
      ...block(
        "marco4",
        "Linha do tempo hoje",
        "Um campo em contato permanente",
        "Clínica, docência e pesquisa seguem se atravessando na prática cotidiana do Instituto.",
      ),
      ...block(
        "espaco",
        "Nosso espaço",
        "Nosso espaço",
        "Venha conhecer o lugar onde os encontros acontecem.",
      ),
      {
        key: "chamada",
        label: "Chamada final",
        value: "Formação que nasce do encontro.",
      },
    ],
  },
  {
    id: "formacoes",
    label: "Formações e supervisão",
    path: "/formacoes",
    fields: [
      ...hero(
        "Formações e supervisão",
        "Formações, cursos, grupos de estudos e supervisão clínica para habitar a Gestalt-terapia com rigor, sensibilidade e presença.",
      ),
      ...block(
        "supervisao",
        "Supervisão",
        "Supervisão clínica",
        "Um espaço para olhar a própria clínica em companhia, com base na Gestalt-terapia. Os grupos abertos aparecem na lista acima; para outros horários, fale com o instituto.",
      ),
    ],
  },
  {
    id: "biblioteca",
    label: "Biblioteca",
    path: "/public-library",
    fields: hero(
      "Biblioteca Viva",
      "Uma curadoria de textos, artigos e recursos para aprofundar seu conhecimento em Gestalt-terapia e awareness.",
    ),
  },
  {
    id: "estante",
    label: "Estante",
    path: "/estante",
    fields: hero(
      "Uma estante de encontros",
      "Livros que atravessam a clínica, acompanham a formação e ampliam nossos modos de estar no mundo.",
    ),
  },
  {
    id: "galeria",
    label: "Galeria",
    path: "/public-gallery",
    fields: hero(
      "Galeria de imagens",
      "Um registro visual dos encontros, vivências e da beleza que floresce no Instituto Figura Viva.",
    ),
  },
  {
    id: "recursos",
    label: "Recursos",
    path: "/recursos",
    fields: hero(
      "Experiências de aprendizagem",
      "Experiências de percepção e pausa para explorar no seu ritmo.",
    ),
  },
  {
    id: "ambientes",
    label: "Ambientes imersivos",
    path: "/recursos/ambientes-3d",
    fields: hero(
      "Ambientes Imersivos",
      "Toque a água do Igarapé, modele argila no ateliê ou explore outros cenários em 3D no seu ritmo.",
    ),
  },
] satisfies {
  id: string;
  label: string;
  path: string;
  fields: PageTextField[];
}[];

export const DEFAULT_TEXTS: Record<string, string> = Object.fromEntries(
  TEXT_PAGES.flatMap((page) =>
    page.fields.map((field) => [`${page.id}.${field.key}`, field.value]),
  ),
);

export const IMAGE_SLOTS = [
  {
    id: "home",
    label: "Fundo da página inicial",
    value: "/assets/fundohero.jpeg",
  },
  {
    id: "instituto",
    label: "Topo do Instituto",
    value: "/assets/fv/heroes/instituto.webp",
  },
  { id: "espaco", label: "Foto do espaço (Instituto)", value: "" },
  {
    id: "fundadora",
    label: "Topo da página da fundadora",
    value: "/assets/fv/heroes/fundadora.webp",
  },
  {
    id: "formacoes",
    label: "Topo de Formações",
    value: "/assets/fv/heroes/formacoes.webp",
  },
  {
    id: "biblioteca",
    label: "Topo da Biblioteca",
    value: "/assets/fv/heroes/biblioteca.webp",
  },
  {
    id: "estante",
    label: "Topo da Estante",
    value: "/assets/fv/heroes/estante.webp",
  },
  {
    id: "galeria",
    label: "Topo da Galeria",
    value: "/assets/fv/heroes/galeria.webp",
  },
  {
    id: "recursos",
    label: "Topo de Recursos",
    value: "/assets/fv/heroes/recursos.webp",
  },
];

export const DEFAULT_IMAGES: Record<string, string> = Object.fromEntries(
  IMAGE_SLOTS.map((slot) => [slot.id, slot.value]),
);

export type Partner = {
  id: string;
  name: string;
  description: string;
  link: string;
  kind: "comercial" | "pessoa";
};
export const DEFAULT_PARTNERS: { items: Partner[] } = { items: [] };
