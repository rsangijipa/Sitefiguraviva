"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Palette,
  Quote,
  Redo2,
  Trash2,
  Underline,
  Undo2,
  Video,
} from "lucide-react";
import { sanitizeHtml } from "@/components/SafeHtml";
import styles from "@/features/blog/classic-blog.module.css";
import {
  escapeHtml,
  hasContent,
  photoFigure,
  PHOTO_CLASS,
  PHOTO_SIZES,
  videoFigure,
  type PhotoSize,
} from "@/features/blog/post-html";
import { uploadAdminAsset } from "@/infrastructure/supabase/storage.client";
import { MAX_ADMIN_IMAGE_BYTES } from "@/lib/admin-upload-limits";
import { getYouTubeVideoId, safeContentUrl } from "@/lib/course-content/media";
import { insertFigure, lockFigures, serializeEditor } from "./editor-html";

const COLORS = [
  { value: "#2f2a22", label: "Padrão" },
  { value: "#00591f", label: "Verde" },
  { value: "#1f4e79", label: "Azul" },
  { value: "#6b3fa0", label: "Roxo" },
  { value: "#a3265a", label: "Rosa" },
  { value: "#b3261e", label: "Vermelho" },
  { value: "#9a5200", label: "Laranja" },
  { value: "#6b6459", label: "Cinza" },
];

const SIZE_LABEL: Record<PhotoSize, string> = {
  pequena: "Pequena",
  media: "Média",
  grande: "Grande",
};

type Panel = "color" | "link" | "video" | null;

const buttonClass =
  "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold text-stone-700 hover:bg-stone-200 disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-white";
const inputClass =
  "min-h-10 min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-800";

/** Editor visual das postagens: o que se vê aqui é o que aparece no blog. */
export function RichTextEditor({
  initialHtml,
  onChange,
  onUploadingChange,
}: {
  initialHtml: string;
  onChange: (html: string) => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const id = useId();
  const editor = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const range = useRef<Range | null>(null);
  const [empty, setEmpty] = useState(!hasContent(initialHtml));
  const [panel, setPanel] = useState<Panel>(null);
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [figure, setFigure] = useState<HTMLElement | null>(null);
  const [alt, setAlt] = useState("");
  const [photoSize, setPhotoSize] = useState<PhotoSize | null>(null);

  // O navegador é dono do conteúdo; o React só coloca o texto inicial.
  const initial = useRef(initialHtml);
  useEffect(() => {
    const root = editor.current;
    if (!root) return;
    root.innerHTML = sanitizeHtml(initial.current);
    lockFigures(root);
    document.execCommand?.("defaultParagraphSeparator", false, "p");
  }, []);

  useEffect(() => {
    const remember = () => {
      const selection = window.getSelection();
      if (
        selection?.rangeCount &&
        editor.current?.contains(selection.anchorNode)
      )
        range.current = selection.getRangeAt(0).cloneRange();
    };
    document.addEventListener("selectionchange", remember);
    return () => document.removeEventListener("selectionchange", remember);
  }, []);

  const emit = useCallback(() => {
    if (!editor.current) return;
    const html = serializeEditor(editor.current);
    setEmpty(!hasContent(html));
    onChange(html);
  }, [onChange]);

  const restore = () => {
    editor.current?.focus();
    const selection = window.getSelection();
    if (!range.current || !selection) return;
    selection.removeAllRanges();
    selection.addRange(range.current);
  };

  const command = (name: string, value?: string) => {
    restore();
    // Sem CSS: a cor vira <font color>, que o sanitizador consegue conferir.
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(name, false, value);
    emit();
  };

  const select = (next: HTMLElement | null) => {
    figure?.removeAttribute("data-selected");
    next?.setAttribute("data-selected", "true");
    setFigure(next);
    setAlt(next?.querySelector("img")?.getAttribute("alt") ?? "");
    setPhotoSize(
      PHOTO_SIZES.find((size) =>
        next?.classList.contains(`${PHOTO_CLASS}-${size}`),
      ) ?? null,
    );
  };

  const openPanel = (next: Panel) => {
    setPanel((current) => (current === next ? null : next));
    setAddress("");
    setError("");
  };

  const placeFigure = (html: string) => {
    if (!editor.current) return;
    range.current = insertFigure(editor.current, html, range.current);
    restore();
    emit();
  };

  const applyAddress = () => {
    if (panel === "video") {
      const videoId = getYouTubeVideoId(address);
      if (!videoId) {
        setError(
          "Não reconhecemos esse link. Cole o endereço de um vídeo do YouTube.",
        );
        return;
      }
      placeFigure(videoFigure(videoId));
    } else {
      const url = safeContentUrl(
        /^(https?:|\/|mailto:)/i.test(address.trim())
          ? address
          : `https://${address.trim()}`,
      );
      if (!url || !address.trim()) {
        setError("Informe um endereço válido, como https://exemplo.com.br.");
        return;
      }
      if (range.current && !range.current.collapsed) command("createLink", url);
      else
        command(
          "insertHTML",
          `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>&nbsp;`,
        );
    }
    openPanel(null);
  };

  const upload = async (selected: File | undefined) => {
    if (!selected) return;
    setError("");
    setUploading(true);
    onUploadingChange(true);
    try {
      const result = await uploadAdminAsset(selected, {
        folder: "uploads/admin",
        kind: "image",
        maxBytes: MAX_ADMIN_IMAGE_BYTES,
        mimeTypes: ["image/png", "image/jpeg", "image/webp"],
      });
      placeFigure(photoFigure(result.url));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Não foi possível enviar.",
      );
    } finally {
      setUploading(false);
      onUploadingChange(false);
      if (file.current) file.current.value = "";
    }
  };

  const tool = (
    label: string,
    Icon: typeof Bold,
    action: () => void,
    options: { text?: string; pressed?: boolean; disabled?: boolean } = {},
  ) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={options.pressed}
      disabled={options.disabled}
      // Mantém a seleção do texto enquanto o botão é usado.
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
      className={buttonClass}
    >
      <Icon size={17} aria-hidden="true" />
      {options.text}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-xl border border-stone-300 bg-white">
      <div
        role="group"
        aria-label="Formatação do texto"
        className="flex flex-wrap items-center gap-0.5 border-b border-stone-300 bg-stone-100 p-1.5"
      >
        <select
          aria-label="Estilo do parágrafo"
          value=""
          onChange={(event) => command("formatBlock", event.target.value)}
          className="h-10 rounded-md border border-stone-300 bg-white px-2 text-sm text-stone-700"
        >
          <option value="" disabled>
            Estilo
          </option>
          <option value="p">Texto normal</option>
          <option value="h2">Título</option>
          <option value="h3">Subtítulo</option>
        </select>
        <select
          aria-label="Tamanho da letra"
          value=""
          onChange={(event) => command("fontSize", event.target.value)}
          className="h-10 rounded-md border border-stone-300 bg-white px-2 text-sm text-stone-700"
        >
          <option value="" disabled>
            Tamanho
          </option>
          <option value="2">Pequeno</option>
          <option value="3">Normal</option>
          <option value="5">Grande</option>
          <option value="6">Muito grande</option>
        </select>
        {tool("Negrito", Bold, () => command("bold"))}
        {tool("Itálico", Italic, () => command("italic"))}
        {tool("Sublinhado", Underline, () => command("underline"))}
        {tool("Cor do texto", Palette, () => openPanel("color"), {
          text: "Cor",
          pressed: panel === "color",
        })}
        {tool("Alinhar à esquerda", AlignLeft, () => command("justifyLeft"))}
        {tool("Centralizar", AlignCenter, () => command("justifyCenter"))}
        {tool("Alinhar à direita", AlignRight, () => command("justifyRight"))}
        {tool("Lista", List, () => command("insertUnorderedList"))}
        {tool("Lista numerada", ListOrdered, () =>
          command("insertOrderedList"),
        )}
        {tool("Citação", Quote, () => command("formatBlock", "blockquote"))}
        {tool("Limpar formatação", Eraser, () => command("removeFormat"))}
        {tool("Desfazer", Undo2, () => command("undo"))}
        {tool("Refazer", Redo2, () => command("redo"))}
        {tool("Inserir link", LinkIcon, () => openPanel("link"), {
          text: "Link",
          pressed: panel === "link",
        })}
        {tool(
          "Inserir foto",
          uploading ? Loader2 : ImagePlus,
          () => file.current?.click(),
          { text: uploading ? "Enviando…" : "Foto", disabled: uploading },
        )}
        {tool("Inserir vídeo", Video, () => openPanel("video"), {
          text: "Vídeo",
          pressed: panel === "video",
        })}
        <input
          ref={file}
          type="file"
          hidden
          aria-label="Escolher foto"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => void upload(event.target.files?.[0])}
        />
      </div>

      {panel === "color" && (
        <div
          role="group"
          aria-label="Cor do texto"
          className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-stone-50 p-3"
        >
          {COLORS.map((color) => (
            <button
              key={color.value}
              type="button"
              title={color.label}
              aria-label={color.label}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => command("foreColor", color.value)}
              className="h-9 w-9 rounded-full border-2 border-white shadow ring-1 ring-stone-400"
              style={{ backgroundColor: color.value }}
            />
          ))}
          <label className="ml-2 flex items-center gap-2 text-sm text-stone-700">
            Outra cor
            <input
              type="color"
              defaultValue="#00591f"
              onChange={(event) => command("foreColor", event.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-stone-300 bg-white"
            />
          </label>
          <span className="text-xs text-stone-600">
            Selecione o texto e escolha a cor.
          </span>
        </div>
      )}

      {(panel === "link" || panel === "video") && (
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-stone-50 p-3">
          <label
            htmlFor={`${id}-address`}
            className="text-sm font-semibold text-stone-700"
          >
            {panel === "video" ? "Link do YouTube" : "Endereço do link"}
          </label>
          <input
            id={`${id}-address`}
            autoFocus
            value={address}
            placeholder={
              panel === "video"
                ? "https://www.youtube.com/watch?v=…"
                : "https://…"
            }
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              applyAddress();
            }}
            className={inputClass}
          />
          <button
            type="button"
            onClick={applyAddress}
            className="min-h-10 rounded-md bg-primary px-4 text-sm font-bold text-white"
          >
            Inserir
          </button>
        </div>
      )}

      {figure && (
        <div
          role="group"
          aria-label="Foto ou vídeo selecionado"
          className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-stone-50 p-3 text-sm text-stone-700"
        >
          {figure.classList.contains(PHOTO_CLASS) && (
            <>
              <span className="font-semibold">Tamanho da foto</span>
              {PHOTO_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={photoSize === size}
                  onClick={() => {
                    figure.className = `${PHOTO_CLASS} ${PHOTO_CLASS}-${size}`;
                    setPhotoSize(size);
                    emit();
                  }}
                  className={buttonClass}
                >
                  {SIZE_LABEL[size]}
                </button>
              ))}
              <input
                aria-label="Descrição da foto para quem não enxerga"
                placeholder="Descrição da foto (acessibilidade)"
                value={alt}
                onChange={(event) => {
                  setAlt(event.target.value);
                  figure
                    .querySelector("img")
                    ?.setAttribute("alt", event.target.value);
                  emit();
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                className={inputClass}
              />
            </>
          )}
          <button
            type="button"
            onClick={() => {
              figure.remove();
              select(null);
              emit();
            }}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 font-semibold text-red-700 hover:bg-red-50"
          >
            <Trash2 size={16} aria-hidden="true" /> Remover
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <div
        ref={editor}
        role="textbox"
        aria-multiline="true"
        aria-label="Texto da postagem"
        contentEditable
        suppressContentEditableWarning
        spellCheck
        data-empty={empty}
        data-placeholder="Escreva aqui…"
        onInput={emit}
        onClick={(event) => {
          event.preventDefault();
          select((event.target as Element).closest<HTMLElement>("figure"));
        }}
        onPaste={(event) => {
          // Cola só o texto: estilos do Word e de outros sites quebram o blog.
          event.preventDefault();
          document.execCommand(
            "insertText",
            false,
            event.clipboardData.getData("text/plain"),
          );
        }}
        onDrop={(event) => event.preventDefault()}
        className={`${styles.body} ${styles.editor}`}
      />
    </div>
  );
}
