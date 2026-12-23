import type { Metadata } from "next";
import PublicPageHero from "@/features/public-site/components/PublicPageHero";
import PublicSiteFrame from "@/features/public-site/components/PublicSiteFrame";
import { listPublishedCourses } from "@/features/content/infrastructure/supabaseContentRepository";
import {
  getCourseLastDate,
  splitCoursesByTimeline,
} from "@/features/courses/domain/course-timeline";
import CoursesListClient from "../curso/CoursesListClient";
import { getSiteContent } from "@/features/public-site/infrastructure/siteContent.server";
import SupervisionContact from "../supervisao/SupervisionContact";

export const metadata: Metadata = {
  title: "Formações e supervisão",
  description:
    "Formações, cursos, grupos de estudos e supervisão clínica em Gestalt-terapia no Instituto Figura Viva.",
  alternates: { canonical: "/formacoes" },
  openGraph: {
    title: "Formações e supervisão | Figura Viva",
    description: "Percursos de estudo e supervisão em Gestalt-terapia.",
  },
};

// Revalidate every hour
export const revalidate = 3600;

// Reads the same Supabase `courses` table (published + open/closed) as the
// homepage's "Formações" section and the /curso/[id] detail page.
export default async function CoursesPage() {
  const { texts } = await getSiteContent();
  const courses = await listPublishedCourses();
  // Courses whose dates already passed move to the history section; the
  // split runs on the server so every visitor sees the same Brazilian date.
  const split = splitCoursesByTimeline(courses);
  const past = split.past;
  // The first course is the featured card: prefer one open for enrollment
  // (stable sort keeps the newest-first order inside each group).
  const current = [...split.current].sort(
    (a, b) => Number(!!b.enrollmentOpen) - Number(!!a.enrollmentOpen),
  );
  const pastCourses = past.map((course) => ({
    ...course,
    enrollmentOpen: false,
    lastDate: getCourseLastDate(course),
  }));

  return (
    <PublicSiteFrame>
      <PublicPageHero
        id="formacoes"
        eyebrow="Formação & estudos"
        title="Formações e supervisão"
        description="Formações, cursos, grupos de estudos e supervisão clínica para habitar a Gestalt-terapia com rigor, sensibilidade e presença."
        backgroundImage="/assets/fv/heroes/formacoes.webp"
      />
      <CoursesListClient courses={current} pastCourses={pastCourses} />
      <section
        id="supervisao"
        aria-labelledby="supervisao-title"
        className="scroll-mt-28 border-t border-border bg-paper px-6 py-16 text-center"
      >
        <div className="mx-auto max-w-3xl">
          <h2
            id="supervisao-title"
            className="font-serif text-3xl text-primary"
          >
            {texts["formacoes.supervisaoTitle"]}
          </h2>
          <p className="mb-8 mt-4 text-base leading-relaxed text-text/80">
            {texts["formacoes.supervisaoText"]}
          </p>
          <SupervisionContact />
        </div>
      </section>
    </PublicSiteFrame>
  );
}
