"use client";

import CourseAgendaEditor from "@/components/admin/courses/CourseAgendaEditor";
import CourseWorkloadInput from "@/components/admin/courses/CourseWorkloadInput";
import {
  agendaSummary,
  courseAgendaSchema,
  type CourseAgenda,
} from "@/features/courses/domain/course-agenda";
import { useState, useEffect } from "react";
import { CourseDoc } from "@/types/lms";
import { getImageSrc } from "@/lib/imageUtils";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Layout,
  List,
  Users,
  MessageSquare,
  Settings,
  FileText,
  Eye,
  EyeOff,
  ExternalLink,
  Clock,
  BookOpen,
  GraduationCap,
  BarChart3,
  Trash2,
  Image as ImageIcon,
  ChevronRight,
  Bell,
  AlertTriangle,
  CalendarClock,
  ClipboardCheck,
} from "lucide-react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import Link from "next/link";
import { cn } from "@/lib/utils";
import ImageUpload from "@/components/admin/ImageUpload";
import SyllabusEditor from "@/components/admin/courses/SyllabusEditor";
import MediatorsEditor from "@/components/admin/courses/MediatorsEditor";
import { useToast } from "@/context/ToastContext";
import { adminCourseService } from "@/services/adminCourseService";
import { motion, AnimatePresence } from "framer-motion";
import CourseCurriculumTab from "./tabs/CourseCurriculumTab";
import CourseStudentsTab from "./tabs/CourseStudentsTab";
import CourseCommunityTab from "./tabs/CourseCommunityTab";
import CourseAnnouncementsTab from "./tabs/CourseAnnouncementsTab";
import CourseMaterialsTab from "./tabs/CourseMaterialsTab";
import CourseSettingsTab from "./tabs/CourseSettingsTab";
import CourseReleaseTab from "./tabs/CourseReleaseTab";
import CourseCompletionTab from "./tabs/CourseCompletionTab";
import { setCourseCommercialState } from "@/app/actions/admin-publishing";
import { EAD_ENABLED } from "@/config/ead";
import { FieldsEditor } from "@/features/operations/components/FieldsEditor";
import type { SignupField } from "@/features/operations/domain/signup-fields";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { FormShell, FormSection } from "@/components/admin/FormShell";

const ALL_TABS = [
  {
    id: "info",
    label: "Informações",
    icon: Layout,
    description: "Dados básicos do curso",
  },
  {
    id: "curriculum",
    label: "Curriculum",
    icon: List,
    description: "Módulos e aulas",
  },
  {
    id: "release",
    label: "Liberação",
    icon: CalendarClock,
    description: "Ordem e datas de abertura das aulas",
  },
  {
    id: "students",
    label: "Alunos",
    icon: Users,
    description: "Matrículas e progresso",
  },
  {
    id: "completion",
    label: "Conclusão",
    icon: ClipboardCheck,
    description: "Aulas concluídas por aluno",
  },
  {
    id: "materials",
    label: "Materiais",
    icon: FileText,
    description: "Downloads e recursos",
  },
  {
    id: "announcements",
    label: "Avisos",
    icon: Bell,
    description: "Comunicados",
  },
  {
    id: "community",
    label: "Comunidade",
    icon: MessageSquare,
    description: "Fórum e discussões",
  },
  {
    id: "settings",
    label: "Configurações",
    icon: Settings,
    description: "Avançado",
  },
];

// Com o EAD oculto, restam a oferta, os valores e o formulário de inscrição.
const TABS = EAD_ENABLED
  ? ALL_TABS
  : ALL_TABS.filter((tab) => tab.id === "info" || tab.id === "settings")
      .map((tab) =>
        tab.id === "settings"
          ? {
              ...tab,
              label: "Oferta e valores",
              description: "Publicação, inscrições e valores",
            }
          : tab,
      )
      .concat({
        id: "form",
        label: "Formulário de inscrição",
        icon: ClipboardCheck,
        description: "Perguntas e opções que a pessoa responde",
      });

export default function CourseEditorClient({
  initialCourse,
  signupFields = [],
}: {
  initialCourse: CourseDoc;
  signupFields?: SignupField[];
}) {
  const [questions, setQuestions] = useState(signupFields);
  const searchParams = useSearchParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [course, setCourse] = useState<CourseDoc>(initialCourse);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Tab State with URL sync
  const requestedTab = searchParams.get("tab");
  const initialTab = TABS.find((tab) => tab.id === requestedTab)?.id ?? "info";
  const [activeTab, setActiveTabState] = useState(initialTab);

  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.replace(`/admin/courses/${course.id}?${params.toString()}`, {
      scroll: false,
    });
  };

  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Track changes
  const updateCourse = (updates: Partial<CourseDoc>) => {
    setCourse((prev) => ({ ...prev, ...updates }));
    setHasUnsavedChanges(true);
  };

  // Save handler
  const handleSaveCourse = async () => {
    if (course.mediators?.some((m) => !m.name.trim())) {
      addToast("Informe o nome de cada mediadora.", "error");
      return;
    }
    if (course.details?.agenda) {
      const valid = courseAgendaSchema.safeParse(course.details.agenda);
      if (!valid.success) {
        addToast(
          valid.error.issues[0]?.message || "Confira os encontros.",
          "error",
        );
        return;
      }
    }
    setIsSaving(true);
    try {
      await adminCourseService.updateCourse(course.id, course);
      addToast("Curso salvo com sucesso!", "success");
      setHasUnsavedChanges(false);
    } catch (error) {
      addToast("Erro ao salvar", "error");
    } finally {
      setIsSaving(false);
    }
  };

  // Publish/Unpublish handler
  const handleTogglePublish = async () => {
    setIsPublishing(true);
    try {
      const result: any = await setCourseCommercialState(
        course.id,
        course.isPublished ? "unpublish" : "publish",
      );
      if (result.success) {
        setCourse({
          ...course,
          status: result.newStatus,
          isPublished: result.isPublished,
          contentRevision: result.contentRevision,
        });
        addToast(
          result.isPublished
            ? "Oferta publicada. Abra as inscrições nas configurações."
            : "Curso despublicado",
          "success",
        );
      } else {
        addToast("Erro: " + result.error, "error");
      }
    } catch (e) {
      addToast("Erro de conexão", "error");
    } finally {
      setIsPublishing(false);
    }
  };

  // Get current tab info
  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <AdminPageShell
      title={course.title || "Novo Curso"}
      description={currentTab.description}
      backLink="/admin/courses"
      className="min-h-0 flex-1 flex flex-col max-w-none"
      actions={
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            {/* Unsaved changes indicator */}
            {hasUnsavedChanges && (
              <span className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 text-orange-600 text-xs font-medium rounded-full">
                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full animate-pulse" />
                Pendentes
              </span>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                window.open(
                  EAD_ENABLED
                    ? `/portal/course/${course.id}`
                    : `/curso/${course.id}`,
                  "_blank",
                )
              }
              className="hidden sm:flex"
              disabled={!EAD_ENABLED && !course.isPublished}
              title={
                !EAD_ENABLED && !course.isPublished
                  ? "Publique o curso para ver a página"
                  : undefined
              }
            >
              <ExternalLink size={16} />
              <span className="ml-2">Ver página</span>
            </Button>

            <Button
              variant={course.isPublished ? "ghost" : "outline"}
              size="sm"
              onClick={handleTogglePublish}
              isLoading={isPublishing}
              className={cn(
                course.isPublished
                  ? "text-orange-600 hover:bg-orange-50"
                  : "text-green-600 border-green-200 hover:bg-green-50",
              )}
            >
              {course.isPublished ? <EyeOff size={16} /> : <Eye size={16} />}
              <span className="ml-2 hidden sm:inline">
                {course.isPublished ? "Despublicar" : "Publicar"}
              </span>
            </Button>

            <Button
              onClick={handleSaveCourse}
              isLoading={isSaving}
              disabled={isSaving}
              size="sm"
              className="shadow-lg shadow-primary/20"
            >
              <Save size={16} />
              <span className="ml-2">Salvar</span>
            </Button>
          </div>
        </div>
      }
    >
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {/* Course workspace navigation */}
        <nav
          aria-label="Seções da edição do curso"
          className="shrink-0 border-b border-stone-200 bg-stone-50/70 px-2 sm:px-3"
        >
          <div
            className="flex overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Editor de curso"
          >
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                role="tab"
                aria-selected={activeTab === tab.id}
                className={cn(
                  "flex items-center gap-2 px-4 py-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset",
                  activeTab === tab.id
                    ? "border-primary text-primary"
                    : "border-transparent text-stone-500 hover:text-stone-800 hover:bg-stone-50",
                )}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </nav>

        <div
          className="flex-1 overflow-y-auto bg-stone-50/40 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8 scroll-smooth"
          data-lenis-prevent
        >
          {/* Draft Warning Banner */}
          {course.status === "draft" && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 p-4 rounded-2xl mb-6 flex items-start gap-3 mt-6 shadow-sm">
              <div className="mt-0.5">
                <AlertTriangle size={20} className="text-amber-600" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Curso em Rascunho</h4>
                <p className="text-sm text-amber-800/80 mt-0.5">
                  Este curso ainda não aparece no site. Preencha os dados e
                  clique em &quot;Publicar&quot;. As inscrições são abertas
                  separadamente, na aba de configurações.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === "info" && (
                <FormShell className="max-w-none grid lg:grid-cols-3 gap-6 bg-transparent border-0 shadow-none p-0">
                  {/* Left Column - Image & Meta */}
                  <div className="lg:col-span-1 space-y-6">
                    <FormSection
                      title="Capa do Curso"
                      description="Imagem de destaque"
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <div className="aspect-video rounded-2xl overflow-hidden bg-stone-100 relative group border border-stone-100 shadow-inner">
                        {course.coverImage ? (
                          <>
                            <Image
                              src={getImageSrc(
                                course.coverImage,
                                "/assets/course-placeholder.jpg",
                              )}
                              alt={course.title}
                              fill
                              priority
                              className="object-cover"
                              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            />
                            <button
                              onClick={() => updateCourse({ coverImage: "" })}
                              className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-stone-300">
                            <ImageIcon size={40} />
                            <span className="text-xs mt-2">Sem imagem</span>
                          </div>
                        )}
                      </div>
                      <ImageUpload
                        defaultImage={course.coverImage || ""}
                        onUpload={(url) => updateCourse({ coverImage: url })}
                        folder="courses/covers"
                      />
                    </FormSection>

                    {EAD_ENABLED && (
                      <FormSection
                        title="Indicadores"
                        description="Visão rápida da estrutura"
                        className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                      >
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-stone-100">
                            <span className="text-sm text-stone-500 flex items-center gap-2">
                              <Users size={16} /> Alunos
                            </span>
                            <span className="font-bold text-stone-800">
                              {course.stats?.studentsCount || 0}
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-stone-100">
                            <span className="text-sm text-stone-500 flex items-center gap-2">
                              <BookOpen size={16} /> Aulas
                            </span>
                            <span className="font-bold text-stone-800">
                              {course.stats?.lessonsCount || 0}
                            </span>
                          </div>
                        </div>
                      </FormSection>
                    )}
                  </div>

                  {/* Right Column - Main Info */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                      <MediatorsEditor
                        value={course.mediators || []}
                        onChange={(mediators) => updateCourse({ mediators })}
                        disabled={isSaving}
                      />
                    </div>
                    <FormSection
                      title="Dados Gerais"
                      description="Como o curso aparece no site"
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Título
                          </label>
                          <input
                            value={course.title || ""}
                            onChange={(e) =>
                              updateCourse({ title: e.target.value })
                            }
                            className="w-full text-xl font-bold p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none"
                            placeholder="Ex: Formação em Gestalt-Terapia"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Subtítulo
                          </label>
                          <input
                            value={course.subtitle || ""}
                            onChange={(e) =>
                              updateCourse({ subtitle: e.target.value })
                            }
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm"
                            placeholder="Frase de destaque..."
                          />
                        </div>
                      </div>
                    </FormSection>

                    <FormSection
                      title="Planejamento"
                      description="Estrutura e instrutoria"
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Instrutor
                          </label>
                          <input
                            value={course.instructor || ""}
                            onChange={(e) =>
                              updateCourse({ instructor: e.target.value })
                            }
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Categoria
                          </label>
                          <input
                            value={course.category || ""}
                            onChange={(e) =>
                              updateCourse({ category: e.target.value })
                            }
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Duração
                          </label>
                          <input
                            value={course.duration || ""}
                            onChange={(e) =>
                              updateCourse({ duration: e.target.value })
                            }
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Nível
                          </label>
                          <select
                            value={course.level || "beginner"}
                            onChange={(e) =>
                              updateCourse({ level: e.target.value })
                            }
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm cursor-pointer"
                          >
                            <option value="beginner">Iniciante</option>
                            <option value="intermediate">Intermediário</option>
                            <option value="advanced">Avançado</option>
                          </select>
                        </div>
                        <div className="col-span-2 min-w-0">
                          <CourseAgendaEditor
                            value={course.details?.agenda}
                            legacyDate={course.date}
                            legacyFrequency={course.frequency}
                            onChange={(agenda) =>
                              updateCourse({
                                details: { ...course.details, agenda },
                                date: agendaSummary(agenda),
                              })
                            }
                          />
                        </div>
                        <div className="col-span-2">
                          <CourseWorkloadInput
                            value={course.workload}
                            onChange={(workload) => updateCourse({ workload })}
                          />
                        </div>
                        <div className="col-span-2 grid gap-4 md:grid-cols-2">
                          {[["location", "Local ou plataforma"]].map(
                            ([key, label]) => (
                              <label key={key} className="text-sm">
                                {label}
                                <input
                                  className="block w-full p-3 border rounded-xl"
                                  type="text"
                                  value={course[key] ?? ""}
                                  onChange={(e) =>
                                    updateCourse({
                                      [key]: e.target.value,
                                    })
                                  }
                                />
                              </label>
                            ),
                          )}
                        </div>
                        <div className="space-y-2 col-span-2">
                          <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 pl-1">
                            Frequência
                          </label>
                          <input
                            value={course.frequency || ""}
                            onChange={(e) =>
                              updateCourse({ frequency: e.target.value })
                            }
                            placeholder="Ex: Encontros quinzenais, 2x por semana"
                            className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none text-sm"
                          />
                        </div>
                      </div>
                    </FormSection>

                    <FormSection
                      title="Descrição"
                      description="Detalhamento do programa"
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <textarea
                        value={course.description || ""}
                        onChange={(e) =>
                          updateCourse({ description: e.target.value })
                        }
                        rows={6}
                        className="w-full p-4 bg-white rounded-xl border border-stone-100 focus:border-primary transition-all outline-none resize-none text-sm"
                      />
                    </FormSection>

                    <FormSection
                      title="Ementa"
                      description="Tópicos exibidos na página do curso para quem está decidindo se inscrever"
                      className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                    >
                      <SyllabusEditor
                        topics={course.syllabus || []}
                        onChange={(syllabus) => updateCourse({ syllabus })}
                      />
                    </FormSection>
                  </div>
                </FormShell>
              )}

              {activeTab === "curriculum" && (
                <CourseCurriculumTab courseId={course.id} />
              )}
              {activeTab === "release" && (
                <CourseReleaseTab courseId={course.id} />
              )}
              {activeTab === "students" && (
                <CourseStudentsTab courseId={course.id} />
              )}
              {activeTab === "completion" && (
                <CourseCompletionTab
                  courseId={course.id}
                  courseTitle={course.title}
                />
              )}
              {activeTab === "materials" && (
                <CourseMaterialsTab courseId={course.id} />
              )}
              {activeTab === "announcements" && (
                <CourseAnnouncementsTab courseId={course.id} />
              )}
              {activeTab === "community" && (
                <CourseCommunityTab courseId={course.id} />
              )}
              {activeTab === "form" && (
                <FieldsEditor
                  courseId={course.id}
                  items={questions}
                  onChange={setQuestions}
                />
              )}
              {activeTab === "settings" && (
                <CourseSettingsTab
                  course={course}
                  onCourseChanged={(updates) =>
                    setCourse((prev) => ({ ...prev, ...updates }))
                  }
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Mobile Save FAB */}
      <div className="fixed bottom-6 right-6 md:hidden">
        <Button
          onClick={handleSaveCourse}
          isLoading={isSaving}
          className="rounded-full w-14 h-14 shadow-2xl"
        >
          <Save size={24} />
        </Button>
      </div>
    </AdminPageShell>
  );
}
