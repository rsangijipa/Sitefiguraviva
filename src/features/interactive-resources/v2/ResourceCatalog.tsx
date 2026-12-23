"use client";
import Link from "next/link";
import { EAD_ENABLED } from "@/config/ead";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  resourceCatalog,
  resourceHref,
  isPublicResource,
  is3dResource,
  type ResourceCategory,
  type ResourceDefinition,
} from "@/components/resources/resourceCatalog";
import { Button } from "./ui";
import { IllustrationSlot } from "./illustration/IllustrationSlot";
import { SLOTS, conceptSlot } from "./illustration/slots";
import "./immersive-3d.css";
const CATEGORIES: ResourceCategory[] = [
  "APRENDER",
  "EXPERIMENTAR",
  "PERCEBER",
  "PAUSAR",
];
const CATEGORY_HINTS: Record<ResourceCategory, string> = {
  APRENDER: "Conceitos e situações para estudar no seu ritmo.",
  EXPERIMENTAR: "Propostas para experimentar e observar o que acontece.",
  PERCEBER: "Perceber o que está presente em você agora.",
  PAUSAR: "Pausas breves para desacelerar.",
};
const categoryName = (value: ResourceCategory) =>
  value.charAt(0) + value.slice(1).toLocaleLowerCase("pt-BR");
const INTENTS: Record<ResourceCategory, string> = {
  APRENDER: "Quero estudar",
  EXPERIMENTAR: "Quero experimentar",
  PERCEBER: "Quero me perceber",
  PAUSAR: "Quero uma pausa",
};
const COVERS = {
  "cartas-gestalticas": SLOTS.copa,
  "figura-e-fundo": SLOTS.rubin,
  "ciclo-do-contato": conceptSlot("autorregulacao"),
  "fronteiras-de-contato": SLOTS.fronteira,
  casoteca: conceptSlot("campo"),
  "polaridades-e-cadeiras": SLOTS.cadeiras,
  chegada: {
    path: "/brand/recursos/chegada/abertura.webp",
    ratio: "16:9" as const,
    alt: "",
    brief: "",
  },
  "mapa-do-corpo": conceptSlot("corpo"),
  "roda-das-emocoes": conceptSlot("polaridades"),
  "necessidades-agora": conceptSlot("presenca"),
  "paisagem-de-pensamentos": conceptSlot("territorio"),
  igarape: {
    path: "/brand/recursos/ambientes-3d/igarape.webp",
    ratio: "16:9" as const,
    alt: "",
    brief: "",
  },
  "sons-para-awareness": SLOTS.practice("ouvir"),
  "sala-de-pausa": SLOTS.practice("respirar"),
  "caixa-de-areia": conceptSlot("campo"),
  "jardim-dos-ciclos": conceptSlot("autorregulacao"),
  "casa-da-arvore": conceptSlot("territorio"),
  "santuario-zen": SLOTS.practice("respirar"),
  "atelie-do-gesto-lento": {
    path: "/brand/recursos/ambientes-3d/atelie.webp",
    ratio: "16:9" as const,
    alt: "",
    brief: "",
  },
  "laboratorio-fenomenologico": conceptSlot("descricao"),
  "atelie-do-experimento": conceptSlot("ajustamento"),
  "escuta-dialogica": conceptSlot("eu-tu"),
};
const SECTIONS: {
  id: string;
  title: string;
  hint: string;
  categories: ResourceCategory[];
}[] = [
  {
    id: "interativos",
    title: "Recursos interativos",
    hint: "Para experimentar, perceber o que está presente e fazer uma pausa.",
    categories: ["EXPERIMENTAR", "PERCEBER", "PAUSAR"],
  },
  {
    id: "educacionais",
    title: "Recursos educacionais e informativos",
    hint: "Para estudar conceitos e situações no seu ritmo.",
    categories: ["APRENDER"],
  },
];
type CatalogCard = Pick<
  ResourceDefinition,
  "slug" | "title" | "description" | "category" | "duration" | "icon"
> & {
  href: string;
  action: string;
};

export function ResourceCatalog({
  formation = false,
  preview = false,
  released = [],
  view = "main",
}: {
  formation?: boolean;
  preview?: boolean;
  released?: string[];
  view?: "main" | "3d";
}) {
  const [category, setCategory] = useState<ResourceCategory | null>(null);
  const [duration, setDuration] = useState("all");
  const Heading = formation ? "h1" : "h2";
  const isImmersiveGallery = !formation && view === "3d";
  const items: CatalogCard[] = resourceCatalog
    .filter((item) =>
      formation
        ? item.visibility === "published" ||
          (item.visibility === "draft" &&
            (preview || released.includes(item.slug)))
        : isPublicResource(item) &&
          (isImmersiveGallery ? is3dResource(item) : !is3dResource(item)),
    )
    .map((item) => ({
      ...item,
      href: preview
        ? `/portal/recursos/${item.slug}?previa=1`
        : formation
          ? `/portal/recursos/${item.slug}`
          : resourceHref(item),
      action:
        preview && item.visibility === "draft"
          ? "Abrir prévia"
          : "Abrir recurso",
    }));
  const available = CATEGORIES.filter((value) =>
    items.some((item) => item.category === value),
  );
  const filtered = items.filter((item) => {
    if (category && item.category !== category) return false;
    if (duration === "all") return true;
    if (duration === "free") return item.duration === "livre";
    const maximum = Number(item.duration.match(/\d+/g)?.at(-1));
    return duration === "short" ? maximum <= 5 : maximum > 5;
  });
  const card = (item: CatalogCard) => {
    const Icon = item.icon;
    const cover = COVERS[item.slug as keyof typeof COVERS];
    return (
      <article className="fv-card fv-resource-card" key={item.slug}>
        {cover && (
          <IllustrationSlot
            slot={cover}
            decorative
            className="fv-catalog-cover"
          />
        )}
        <Icon size={24} strokeWidth={2} aria-hidden="true" />
        <h3>{item.title}</h3>
        <p>{item.description}</p>
        <span className="fv-reference">
          {item.duration === "livre" ? "Tempo livre" : item.duration}
        </span>
        <div className="fv-actions">
          <Link
            className="fv-card-action"
            href={item.href}
            aria-label={`${item.action}: ${item.title}`}
          >
            {item.action}
          </Link>
        </div>
      </article>
    );
  };
  const group = (value: ResourceCategory, Tag: "h2" | "h3") => {
    const grouped = filtered.filter((item) => item.category === value);
    if (!grouped.length) return null;
    return (
      <section
        className="fv-catalog-group"
        key={value}
        aria-labelledby={`categoria-${value.toLowerCase()}`}
      >
        <header className="fv-catalog-heading">
          <Tag id={`categoria-${value.toLowerCase()}`}>
            {categoryName(value)}
          </Tag>
          <p>{CATEGORY_HINTS[value]}</p>
        </header>
        <div className="fv-cards">{grouped.map(card)}</div>
      </section>
    );
  };
  const sectioned = !formation && view === "main";
  return (
    <section
      className="fv-resources"
      data-register="institucional"
      aria-label="Recursos Interativos"
    >
      <div className="fv-content">
        {formation && (
          <header className="fv-header">
            <span className="fv-label">Figura Viva · Formação</span>
            <Heading>{"Recursos da formação"}</Heading>
            <p>Escolha uma possibilidade para este encontro.</p>
          </header>
        )}
        <div className="fv-catalog-discovery">
          <div>
            <span className="fv-label">O que cabe agora?</span>
            <p>Escolha pelo que você procura e pelo tempo disponível.</p>
          </div>
          <label className="fv-field">
            <span>Tempo disponível</span>
            <select
              value={duration}
              onChange={(event) => setDuration(event.target.value)}
            >
              <option value="all">Qualquer duração</option>
              <option value="short">Até 5 minutos</option>
              <option value="long">Mais de 5 minutos</option>
              <option value="free">Tempo livre</option>
            </select>
          </label>
        </div>
        {view !== "3d" && available.length > 1 && (
          <div
            className="fv-actions fv-catalog-filter"
            role="group"
            aria-label="Filtrar por categoria"
          >
            <Button
              secondary
              aria-pressed={!category}
              onClick={() => setCategory(null)}
            >
              Todos <span className="fv-count">{items.length}</span>
            </Button>
            {available.map((value) => (
              <Button
                secondary
                key={value}
                aria-pressed={category === value}
                onClick={() => setCategory(value)}
              >
                {categoryName(value)}{" "}
                <span className="fv-count">
                  {items.filter((item) => item.category === value).length}
                </span>
              </Button>
            ))}
          </div>
        )}
        <p className="fv-mode-status" role="status">
          {filtered.length}{" "}
          {filtered.length === 1
            ? "recurso disponível"
            : "recursos disponíveis"}
          .{category ? ` ${INTENTS[category]}.` : ""}
        </p>
        {view === "3d"
          ? filtered.length > 0 && (
              <div className="fv-cards fv-cards--3d">{filtered.map(card)}</div>
            )
          : sectioned
            ? SECTIONS.map((section) => {
                const inSection = section.categories.filter((value) =>
                  filtered.some((item) => item.category === value),
                );
                if (!inSection.length) return null;
                return (
                  <section
                    className="fv-catalog-section"
                    key={section.id}
                    aria-labelledby={`secao-${section.id}`}
                  >
                    <header className="fv-catalog-section-head">
                      <h2 id={`secao-${section.id}`}>{section.title}</h2>
                      <p>{section.hint}</p>
                    </header>
                    {inSection.map((value) => group(value, "h3"))}
                  </section>
                );
              })
            : available.map((value) => group(value, "h2"))}
        {!filtered.length && (
          <div className="fv-note">
            <p>Nenhum recurso corresponde a esta combinação.</p>
            <Button
              secondary
              onClick={() => {
                setCategory(null);
                setDuration("all");
              }}
            >
              Limpar filtros
            </Button>
          </div>
        )}
        {formation ? (
          <div className="fv-actions">
            <Link href="/portal/recursos/meus-registros">
              Meus registros privados
            </Link>
            {preview && (
              <Link href="/portal/recursos/revisao">Trabalho editorial</Link>
            )}
          </div>
        ) : view === "3d" ? (
          <div className="fv-actions">
            <Link className="fv-card-action" href="/recursos">
              Ver todos os recursos
            </Link>
          </div>
        ) : (
          EAD_ENABLED && (
            <aside className="fv-catalog-cta" aria-label="Recursos da formação">
              <div>
                <span className="fv-label">Para quem está em formação</span>
                <p>
                  Alunos matriculados encontram recursos de estudo exclusivos e
                  um histórico privado de registros.
                </p>
              </div>
              <Link className="fv-card-action" href="/portal/recursos">
                Entrar nos recursos da formação{" "}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </aside>
          )
        )}
      </div>
    </section>
  );
}
