"use client";

import { useCallback, useId, useRef, useState } from "react";
import { Eye, PencilLine, Save } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import FileUpload from "@/components/admin/FileUpload";
import { sanitizeHtml } from "@/components/SafeHtml";
import { saveBlogPostAction } from "@/app/actions/blog";
import Button from "@/components/ui/Button";
import { postDay } from "@/features/blog/blog-archive";
import { BlogPostArticle } from "@/features/blog/BlogPostArticle";
import { toDiaryBlock } from "@/features/blog/diary-blocks";
import { blockToHtml, firstImage, hasContent } from "@/features/blog/post-html";
import styles from "@/features/blog/classic-blog.module.css";
import { RichTextEditor } from "./RichTextEditor";

interface BlogPostFormProps {
  post?: any;
  onSuccess: () => void;
  onCancel: () => void;
  onDirty: () => void;
}

const field =
  "w-full min-h-11 rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
const labelClass = "mb-1 block text-sm font-semibold text-stone-700";

const splitTags = (value: string) => [
  ...new Set(
    value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  ),
];

export function BlogPostForm({
  post,
  onSuccess,
  onCancel,
  onDirty,
}: BlogPostFormProps) {
  const { addToast } = useToast();
  const id = useId();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const [initial] = useState(() => {
    const block = post ? toDiaryBlock(post) : null;
    const today = postDay(new Date().toISOString())!;
    return {
      block,
      today,
      // Formatos antigos (foto, vídeo, frase) viram uma postagem editável.
      html: block ? blockToHtml(block) : "",
      day: (block && postDay(block.date)) || today,
    };
  });
  const [html, setHtml] = useState(initial.html);
  const [data, setData] = useState({
    title: post?.title || "",
    excerpt: post?.excerpt || "",
    author: post?.author || "",
    tags: initial.block?.tags.join(", ") ?? "",
    day: initial.day,
    type: post?.type === "library" ? "library" : "blog",
    pdf_url: post?.pdf_url || post?.pdfUrl || "",
  });

  const set = (key: keyof typeof data, value: string) => {
    setData((current) => ({ ...current, [key]: value }));
    onDirty();
  };
  const changeHtml = useCallback(
    (value: string) => {
      setHtml(value);
      onDirty();
    },
    [onDirty],
  );

  const isBlog = data.type === "blog";
  const tags = splitTags(data.tags);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isUploading || isSubmitting) return;
    if (isBlog && !hasContent(html)) {
      addToast("Escreva um texto ou insira uma foto ou vídeo.", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await saveBlogPostAction(post?.id || null, {
        title: data.title,
        excerpt: data.excerpt,
        author: data.author,
        tags,
        type: data.type,
        pdf_url: data.pdf_url,
        content: isBlog ? sanitizeHtml(html) : post?.content || "",
        image: isBlog ? firstImage(html) : post?.image || "",
        post_format: "article",
        readingTime: post?.readingTime || "",
        published_on: data.day !== initial.day ? data.day : undefined,
      });
      if (!res.success) throw new Error(res.error);
      addToast(
        post ? "Postagem atualizada." : "Postagem publicada.",
        "success",
      );
      onSuccess();
    } catch (error) {
      addToast(
        `Não foi possível salvar: ${error instanceof Error ? error.message : "tente novamente."}`,
        "error",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form ref={form} onSubmit={handleSubmit} className="space-y-5">
      {/* Escondido, e não desmontado: a pré-visualização não perde o texto. */}
      <div hidden={preview} className="space-y-4">
        <div
          role="group"
          aria-label="Tipo de publicação"
          className="flex gap-2"
        >
          {[
            { value: "blog", label: "Postagem do blog" },
            { value: "library", label: "Material em PDF" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={data.type === option.value}
              onClick={() => set("type", option.value)}
              className="min-h-10 rounded-full border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
            >
              {option.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor={`${id}-title`} className={labelClass}>
            Título
          </label>
          <input
            id={`${id}-title`}
            required
            maxLength={200}
            value={data.title}
            onChange={(event) => set("title", event.target.value)}
            className={field}
          />
        </div>

        <div hidden={!isBlog}>
          <p className={labelClass}>Texto, fotos e vídeos</p>
          <RichTextEditor
            initialHtml={initial.html}
            onChange={changeHtml}
            onUploadingChange={setIsUploading}
          />
        </div>

        {!isBlog && (
          <div>
            <p className={labelClass}>Arquivo PDF</p>
            <FileUpload
              defaultFile={data.pdf_url}
              onUpload={(file) => set("pdf_url", file.url)}
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${id}-author`} className={labelClass}>
              Quem escreveu
            </label>
            <input
              id={`${id}-author`}
              maxLength={120}
              value={data.author}
              onChange={(event) => set("author", event.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor={`${id}-day`} className={labelClass}>
              Data
            </label>
            <input
              id={`${id}-day`}
              type="date"
              required
              max={initial.today}
              value={data.day}
              onChange={(event) => set("day", event.target.value)}
              className={field}
            />
          </div>
          <div>
            <label htmlFor={`${id}-tags`} className={labelClass}>
              Marcadores
            </label>
            <input
              id={`${id}-tags`}
              value={data.tags}
              placeholder="poesia, clínica"
              onChange={(event) => set("tags", event.target.value)}
              className={field}
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${id}-excerpt`} className={labelClass}>
            Resumo (opcional)
          </label>
          <textarea
            id={`${id}-excerpt`}
            rows={2}
            value={data.excerpt}
            onChange={(event) => set("excerpt", event.target.value)}
            className={field}
          />
          <p className="mt-1 text-xs text-stone-600">
            Aparece na página inicial. Em branco, usamos o começo do texto.
          </p>
        </div>
      </div>

      {preview && (
        <section aria-label="Pré-visualização" className={styles.preview}>
          <BlogPostArticle
            title={data.title || "Sem título"}
            date={`${data.day}T12:00:00-03:00`}
            author={data.author || null}
            tags={tags}
            safeHtml={sanitizeHtml(html)}
          />
        </section>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200 pt-4">
        <Button variant="ghost" type="button" onClick={onCancel}>
          Cancelar
        </Button>
        {isBlog && (
          <Button
            variant="outline"
            type="button"
            disabled={isUploading}
            leftIcon={preview ? <PencilLine size={16} /> : <Eye size={16} />}
            onClick={() => setPreview((current) => !current)}
          >
            {preview ? "Voltar a editar" : "Pré-visualizar"}
          </Button>
        )}
        <Button
          type="submit"
          isLoading={isSubmitting}
          disabled={isUploading || isSubmitting}
          leftIcon={<Save size={16} />}
          // Campo obrigatório escondido não mostra o aviso do navegador.
          onClick={(event) => {
            if (!preview || form.current?.checkValidity()) return;
            event.preventDefault();
            setPreview(false);
            addToast("Preencha o título e a data.", "error");
          }}
        >
          {post ? "Salvar alterações" : "Publicar"}
        </Button>
      </div>
    </form>
  );
}
