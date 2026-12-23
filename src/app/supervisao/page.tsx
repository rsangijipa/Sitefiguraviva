import type { Metadata } from "next";
import PublicPageHero from "@/features/public-site/components/PublicPageHero";
import PublicSiteFrame from "@/features/public-site/components/PublicSiteFrame";
import { listPublishedCourses } from "@/features/content/infrastructure/supabaseContentRepository";
import { isCoursePast } from "@/features/courses/domain/course-timeline";
import CoursesListClient from "../curso/CoursesListClient";
import SupervisionContact from "./SupervisionContact";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Supervisão clínica",
  description:
    "Supervisão clínica em Gestalt-terapia no Instituto Figura Viva. Conheça os grupos e fale com o instituto.",
  alternates: { canonical: "/supervisao" },
  openGraph: {
    title: "Supervisão clínica | Figura Viva",
    description: "Supervisão clínica em Gestalt-terapia.",
  },
};

const isSupervision = (course: { title?: string; category?: string }) =>
  /supervis/i.test(`${course.title ?? ""} ${course.category ?? ""}`);

export default async function SupervisionPage() {
  const courses = (await listPublishedCourses()).filter(
    (course) => isSupervision(course) && !isCoursePast(course),
  );
  return (
    <PublicSiteFrame>
      <PublicPageHero
        eyebrow="Supervisão"
        title="Supervisão clínica"
        description="Um espaço para olhar a própria clínica em companhia, com base na Gestalt-terapia."
        backgroundImage="/assets/fv/heroes/instituto.webp"
        actions={<SupervisionContact />}
      />
      {courses.length > 0 ? (
        <CoursesListClient courses={courses} pastCourses={[]} />
      ) : (
        <section className="mx-auto max-w-3xl px-6 py-16 text-center">
          <h2 className="font-serif text-3xl text-primary">
            Próximos grupos em preparação
          </h2>
          <p className="mt-4 text-base leading-relaxed text-text/80">
            Não há grupo de supervisão com inscrições no site neste momento.
            Escreva para o instituto pelo WhatsApp e conte o que você procura.
          </p>
        </section>
      )}
    </PublicSiteFrame>
  );
}
