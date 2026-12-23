"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useBlogPosts } from "@/hooks/useContent";
import { useToast } from "@/context/ToastContext";
import {
  Plus,
  Trash2,
  Edit,
  FileText,
  BookOpen,
  ExternalLink,
  Image as ImageIcon,
  User,
  Calendar,
  Quote,
  Video,
  AlignLeft,
} from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/Badge";
import { deleteBlogPostAction } from "@/app/actions/blog";
import { formatDay } from "@/features/operations/domain/finance";
import { postDay } from "@/features/blog/blog-archive";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
} from "@/components/ui/Modal";
import { BlogPostForm } from "./components/BlogPostForm";
import { DiaryLayoutPanel } from "./components/DiaryLayoutPanel";
import { DIARY_KIND_LABELS, toDiaryBlock } from "@/features/blog/diary-blocks";

const kindOf = (row: any) => toDiaryBlock(row).kind;

export default function BlogManager() {
  const { data: blogPosts = [], isLoading, refetch } = useBlogPosts(true);
  const { addToast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const dirty = useRef(false);
  const markDirty = useCallback(() => {
    dirty.current = true;
  }, []);
  // Um clique fora da janela não pode apagar um texto que ainda não foi salvo.
  const closeForm = useCallback(() => {
    if (
      dirty.current &&
      !confirm("Fechar sem salvar? O que você escreveu será perdido.")
    )
      return;
    dirty.current = false;
    setIsModalOpen(false);
  }, []);
  const handleEdit = (post: any) => {
    dirty.current = false;
    setEditingPost(post);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Tem certeza que deseja excluir "${title}"?`)) return;

    startTransition(async () => {
      try {
        const result = await deleteBlogPostAction(id);
        if (!result.success) throw new Error(result.error);
        addToast("Publicação excluída.", "success");
        refetch();
      } catch (error) {
        console.error("Delete error", error);
        addToast("Erro ao excluir.", "error");
      }
    });
  };

  const columns: Column<any>[] = [
    {
      key: "title",
      label: "Publicação",
      render: (row) => {
        const format = kindOf(row);
        return (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center text-stone-500 shrink-0 overflow-hidden border border-stone-200">
              {row.image ? (
                <img
                  src={row.image}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : format === "quote" ? (
                <Quote size={18} className="text-amber-700" />
              ) : format === "video" ? (
                <Video size={18} className="text-red-600" />
              ) : format === "text" ? (
                <AlignLeft size={18} className="text-stone-600" />
              ) : row.type === "library" ? (
                <FileText size={18} className="text-emerald-700" />
              ) : (
                <BookOpen size={18} className="text-stone-500" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-stone-800 text-sm line-clamp-1">
                {row.title}
              </span>
              <div className="flex items-center gap-2 text-[10px] text-stone-400 font-mono">
                <User size={10} /> {row.author || "Instituto Figura Viva"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "type",
      label: "Formato",
      render: (row) => {
        if (row.type === "library") {
          return (
            <Badge variant="secondary" className="font-bold">
              PDF da biblioteca
            </Badge>
          );
        }
        return (
          <Badge
            variant="outline"
            className="border-stone-300 font-bold text-primary"
          >
            {DIARY_KIND_LABELS[kindOf(row)]}
          </Badge>
        );
      },
    },
    {
      key: "date",
      label: "Data",
      render: (row) => (
        <div className="flex items-center gap-1.5 text-xs text-stone-500 font-medium whitespace-nowrap">
          <Calendar size={12} className="text-stone-300" />
          {formatDay(postDay(toDiaryBlock(row).date) ?? "—")}
        </div>
      ),
    },
  ];

  return (
    <AdminPageShell
      title="Diário visual"
      description="Escreva como em um blog: texto, fotos e vídeos do YouTube na mesma postagem."
      breadcrumbs={[{ label: "Blog" }]}
      actions={
        <button
          onClick={() => {
            dirty.current = false;
            setEditingPost(null);
            setIsModalOpen(true);
          }}
          className="bg-primary text-white px-5 py-3 rounded-xl flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider hover:bg-gold transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <Plus size={16} aria-hidden="true" /> Nova postagem
        </button>
      }
    >
      <DataTable
        data={blogPosts}
        columns={columns}
        isLoading={isLoading}
        searchKey="title"
        searchPlaceholder="Buscar por título..."
        actions={(row) => (
          <div className="flex items-center justify-end gap-1">
            {row.pdf_url && (
              <a
                href={row.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-stone-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all"
                title="Ver PDF"
              >
                <ExternalLink size={18} />
              </a>
            )}
            <button
              onClick={() => handleEdit(row)}
              className="p-2 text-stone-400 hover:text-gold hover:bg-gold/5 rounded-xl transition-all cursor-pointer"
              title="Editar"
              aria-label={`Editar ${row.title}`}
            >
              <Edit size={18} />
            </button>
            <button
              onClick={() => handleDelete(row.id, row.title)}
              disabled={isPending}
              className="p-2 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
              title="Excluir"
              aria-label={`Excluir ${row.title}`}
            >
              <Trash2 size={18} />
            </button>
          </div>
        )}
      />

      <DiaryLayoutPanel />

      <Modal
        isOpen={isModalOpen}
        onClose={closeForm}
        ariaLabel={editingPost ? "Editar postagem" : "Nova postagem"}
      >
        <ModalContent size="lg">
          <ModalHeader>
            <h2 className="font-serif text-2xl font-bold text-stone-800">
              {editingPost ? "Editar postagem" : "Nova postagem"}
            </h2>
          </ModalHeader>
          <ModalBody>
            <BlogPostForm
              post={editingPost}
              onDirty={markDirty}
              onSuccess={() => {
                dirty.current = false;
                setIsModalOpen(false);
                refetch();
              }}
              onCancel={closeForm}
            />
          </ModalBody>
        </ModalContent>
      </Modal>
    </AdminPageShell>
  );
}
