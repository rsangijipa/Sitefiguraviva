"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, ExternalLink } from "lucide-react";
import {
  DEFAULT_FOUNDER,
  DEFAULT_INSTITUTE,
  DEFAULT_HOME,
  DEFAULT_CONFIG,
  DEFAULT_LEGAL,
  DEFAULT_SEO,
  getSiteSettings,
} from "@/lib/siteSettings";
import { updateSiteSettings } from "@/app/actions/siteSettings";
import { useToast } from "@/context/ToastContext";
import {
  DEFAULT_IMAGES,
  DEFAULT_PARTNERS,
  DEFAULT_TEXTS,
  IMAGE_SLOTS,
  TEXT_PAGES,
} from "@/lib/page-content";
import ImageField from "./components/ImageField";
import PartnersSettings from "./components/PartnersSettings";
import ProfileSettings from "./components/ProfileSettings";
import LegalSettings from "./components/LegalSettings";
import SeoSettings from "./components/SeoSettings";
import ContentSettingsEditor, {
  type ContentField,
} from "./components/ContentSettingsEditor";

const tabs = [
  { id: "perfil", label: "Perfil", path: "" },
  { id: "textos", label: "Textos", path: "/" },
  { id: "imagens", label: "Imagens", path: "/" },
  { id: "parceiros", label: "Parceiros", path: "/instituto" },
  { id: "config", label: "Contato e som", path: "/" },
  { id: "seo", label: "SEO e busca", path: "/" },
  { id: "legal", label: "Privacidade e termos", path: "/privacidade" },
] as const;
type Tab = (typeof tabs)[number]["id"];

const founderFields: ContentField[] = [
  { key: "name", label: "Nome da fundadora" },
  { key: "role", label: "Título profissional" },
  { key: "bio", label: "Biografia", multiline: true },
  { key: "link", label: "Link do currículo Lattes" },
];

/** Carrega uma seção e guarda o rascunho enquanto a pessoa troca de aba. */
function useSection(
  key: Parameters<typeof getSiteSettings>[0] | any,
  defaults: any,
) {
  const [draft, setDraft] = useState<Record<string, any> | null>(null);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["siteSettings", key],
    queryFn: () => getSiteSettings<any>(key, defaults, true),
    staleTime: 0,
  });
  useEffect(() => {
    if (query.data && !query.isFetching && !query.isError)
      setDraft((current) => current ?? query.data);
  }, [query.data, query.isFetching, query.isError]);
  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const payload: Record<string, any> = { ...draft };
      if (key === "seo" && typeof payload.keywords === "string")
        payload.keywords = payload.keywords
          .split(",")
          .map((item: string) => item.trim())
          .filter(Boolean);
      const result = await updateSiteSettings(key, payload);
      if (!result.success) throw new Error(result.error);
      await client.invalidateQueries({ queryKey: ["siteSettings", key] });
      addToast("Alterações publicadas com sucesso.", "success");
    } catch (error) {
      addToast(
        error instanceof Error
          ? error.message
          : "Erro ao salvar as configurações.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };
  return {
    form: (draft ?? {}) as Record<string, any>,
    setForm: setDraft,
    ready: draft !== null,
    failed: query.isError,
    retry: () => query.refetch(),
    /** Descarta o rascunho e lê de novo o que está no banco. */
    reload: () => {
      setDraft(null);
      void client.invalidateQueries({ queryKey: ["siteSettings", key] });
    },
    saving,
    save,
  };
}
type Section = ReturnType<typeof useSection>;

/** Só mostra o formulário depois de ler o banco: salvar padrões apagaria o conteúdo. */
function Loaded({
  sections,
  children,
}: {
  sections: Section[];
  children: ReactNode;
}) {
  const failed = sections.filter((section) => section.failed);
  if (failed.length)
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 p-5 text-red-700"
      >
        Não foi possível carregar as configurações.
        <button
          type="button"
          onClick={() => failed.forEach((section) => section.retry())}
          className="ml-3 underline"
        >
          Tentar novamente
        </button>
      </div>
    );
  if (!sections.every((section) => section.ready))
    return <p role="status">Carregando conteúdo salvo…</p>;
  return <>{children}</>;
}

function SaveButton({ section, label }: { section: Section; label: string }) {
  return (
    <button
      type="button"
      onClick={section.save}
      disabled={section.saving}
      className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-white hover:bg-gold"
    >
      <Save size={18} />
      {section.saving ? "Salvando…" : label}
    </button>
  );
}

function Group({
  title,
  path,
  children,
}: {
  title: string;
  path: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-5 py-8 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl text-primary">{title}</h2>
        <a
          href={path}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ver página: ${title}`}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline"
        >
          Ver página <ExternalLink size={16} />
        </a>
      </div>
      {children}
    </section>
  );
}

const homeFields: ContentField[] = [
  { key: "heroTitle", label: "Título de abertura" },
  { key: "heroAccent", label: "Nome em destaque" },
  { key: "heroDescription", label: "Texto de abertura", multiline: true },
  { key: "coursesTitle", label: "Título da seção de formações" },
  {
    key: "coursesDescription",
    label: "Apresentação das formações",
    multiline: true,
  },
  { key: "blogTitle", label: "Título do blog" },
  { key: "libraryTitle", label: "Título da biblioteca" },
  {
    key: "blogDescription",
    label: "Apresentação do blog e da biblioteca",
    multiline: true,
  },
  { key: "faqTitle", label: "Título das perguntas frequentes" },
];
const instituteFields: ContentField[] = [
  { key: "title", label: "Título da página do Instituto" },
  { key: "subtitle", label: "Apresentação do Instituto", multiline: true },
  { key: "manifesto_title", label: "Título do manifesto" },
  {
    key: "manifesto_text",
    label: "Resumo do manifesto na página do Instituto",
    multiline: true,
  },
  {
    key: "manifesto_description",
    label: "Apresentação da página do manifesto",
    multiline: true,
  },
  {
    key: "manifesto_body",
    label: "Texto completo do manifesto",
    multiline: true,
    hint: "Separe os parágrafos com uma linha em branco.",
  },
  { key: "quote", label: "Frase em destaque no manifesto" },
  { key: "address", label: "Endereço no rodapé" },
];
const configFields: ContentField[] = [
  {
    key: "whatsappNumber",
    label: "WhatsApp",
    hint: "DDI + DDD + telefone, apenas números. Ex.: 5569992481585.",
  },
  {
    key: "whatsappMessage",
    label: "Mensagem inicial do WhatsApp",
    multiline: true,
  },
];

export default function AdminContentPage() {
  const [active, setActive] = useState<Tab>("perfil");
  const home = useSection("home", DEFAULT_HOME);
  const institute = useSection("institute", DEFAULT_INSTITUTE);
  const founder = useSection("founder", DEFAULT_FOUNDER);
  const texts = useSection("texts", DEFAULT_TEXTS);
  const images = useSection("images", DEFAULT_IMAGES);
  const partners = useSection("partners", DEFAULT_PARTNERS);
  const config = useSection("config", DEFAULT_CONFIG);
  const seo = useSection("seo", DEFAULT_SEO);
  const legal = useSection("legal", DEFAULT_LEGAL);
  const card =
    "max-w-4xl space-y-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-8";

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="font-serif text-3xl text-primary">Configurações</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          Seu perfil e o conteúdo do site. Cursos, artigos, documentos e fotos
          da galeria têm suas próprias páginas de cadastro.
        </p>
      </div>
      <nav
        aria-label="Seções das configurações"
        className="flex max-w-full gap-2 overflow-x-auto border-b border-stone-200 pb-2"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-current={active === tab.id ? "page" : undefined}
            onClick={() => setActive(tab.id)}
            className={
              "min-h-11 whitespace-nowrap rounded-lg px-4 text-sm font-semibold " +
              (active === tab.id
                ? "bg-primary text-white"
                : "text-primary hover:bg-stone-100")
            }
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {active === "perfil" && (
        <ProfileSettings
          onSynced={() => {
            config.reload();
            founder.reload();
          }}
        />
      )}

      {active === "textos" && (
        <div className={`${card} divide-y divide-stone-300 !space-y-0`}>
          <Group title="Página inicial" path="/">
            <Loaded sections={[home]}>
              <ContentSettingsEditor
                idPrefix="home-"
                fields={homeFields}
                value={home.form}
                onChange={home.setForm}
              />
              <SaveButton section={home} label="Salvar página inicial" />
            </Loaded>
          </Group>
          <Group title="Instituto e manifesto" path="/instituto">
            <Loaded sections={[institute]}>
              <ContentSettingsEditor
                idPrefix="institute-"
                fields={instituteFields}
                value={institute.form}
                onChange={institute.setForm}
              />
              <SaveButton section={institute} label="Salvar Instituto" />
            </Loaded>
          </Group>
          <Group title="Fundadora" path="/instituto/fundadora">
            <Loaded sections={[founder]}>
              <ContentSettingsEditor
                idPrefix="founder-"
                fields={founderFields}
                value={founder.form}
                onChange={founder.setForm}
              />
              <SaveButton section={founder} label="Salvar fundadora" />
            </Loaded>
          </Group>
          {TEXT_PAGES.map((page) => (
            <Group key={page.id} title={page.label} path={page.path}>
              <Loaded sections={[texts]}>
                <ContentSettingsEditor
                  fields={page.fields.map((field) => ({
                    ...field,
                    key: `${page.id}.${field.key}`,
                  }))}
                  value={texts.form}
                  onChange={texts.setForm}
                />
                <SaveButton section={texts} label={`Salvar ${page.label}`} />
              </Loaded>
            </Group>
          ))}
        </div>
      )}

      {active === "imagens" && (
        <Loaded sections={[images, founder]}>
          <div className={card}>
            <div className="grid gap-4 sm:grid-cols-2">
              {IMAGE_SLOTS.map((slot) => (
                <ImageField
                  key={slot.id}
                  label={slot.label}
                  value={images.form[slot.id] || slot.value}
                  fallback={slot.value}
                  onChange={(url) =>
                    images.setForm((current) => ({
                      ...current,
                      [slot.id]: url,
                    }))
                  }
                />
              ))}
            </div>
            <SaveButton section={images} label="Salvar imagens" />
            <hr className="border-stone-300" />
            <div className="max-w-sm">
              <ImageField
                label="Retrato da fundadora"
                value={founder.form.image || ""}
                fallback={DEFAULT_FOUNDER.image}
                onChange={(image) =>
                  founder.setForm((current) => ({ ...current, image }))
                }
              />
            </div>
            <SaveButton section={founder} label="Salvar retrato" />
          </div>
        </Loaded>
      )}

      {active === "parceiros" && (
        <Loaded sections={[partners]}>
          <div className={card}>
            <PartnersSettings
              items={partners.form.items || []}
              onChange={(items) => partners.setForm({ items })}
            />
            <SaveButton section={partners} label="Salvar parceiros" />
          </div>
        </Loaded>
      )}

      {active === "config" && (
        <Loaded sections={[config]}>
          <div className={card}>
            <ContentSettingsEditor
              fields={configFields}
              value={config.form}
              onChange={config.setForm}
            />
            <SaveButton section={config} label="Salvar contato" />
          </div>
        </Loaded>
      )}

      {active === "seo" && (
        <Loaded sections={[seo]}>
          <SeoSettings
            seoForm={seo.form}
            setSeoForm={seo.setForm}
            handleSeoSave={seo.save}
            loading={seo.saving}
          />
        </Loaded>
      )}

      {active === "legal" && (
        <Loaded sections={[legal]}>
          <LegalSettings
            legalForm={legal.form as any}
            setLegalForm={legal.setForm}
            handleLegalSave={legal.save}
            loading={legal.saving}
          />
        </Loaded>
      )}
    </div>
  );
}
