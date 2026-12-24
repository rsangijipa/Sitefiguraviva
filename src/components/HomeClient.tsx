"use client";

import dynamic from "next/dynamic";

// import { useApp } from '../context/AppContext'; (Removed)
import { DEFAULT_HOME, type HomeSettings } from "@/lib/site-content";
import { DEFAULT_CONFIG, type ConfigSettings } from "@/lib/siteSettings";
import Navbar from "./Navbar";
import Footer from "./Footer";
import AlertBar from "./AlertBar";
import HeroSection from "./sections/HeroSection";
import CoursesSection from "./sections/CoursesSection";
import { useSearchParams, useRouter } from "next/navigation";

const BlogSection = dynamic(() => import("./sections/BlogSection"));
const InstagramSection = dynamic(() => import("./InstagramSection"));
const FAQSection = dynamic(() => import("./sections/FAQSection"));
const ScrollProgressBar = dynamic(() => import("./motion/ScrollProgressBar"));

const GalleryModal = dynamic(() => import("./GalleryModal"), { ssr: false });
const CalendarModal = dynamic(() => import("./CalendarModal"), { ssr: false });
const PDFReader = dynamic(() => import("./PDFReader"), { ssr: false });
const CourseModal = dynamic(() => import("./CourseModal"), { ssr: false });
const BlogPostModal = dynamic(() => import("./BlogPostModal"), {
  ssr: false,
});
const LegalModal = dynamic(() => import("./LegalModal"), { ssr: false });

// interface HomeClientProps removed

import {
  useCourses,
  useBlogPosts,
  usePublicGallery,
} from "../hooks/useContent";
import Reveal from "./motion/Reveal";

interface HomeClientProps {
  initialData?: {
    courses?: any[];
    posts?: any[];
    gallery: any[];
    home?: HomeSettings;
    config?: ConfigSettings;
  };
}

export default function HomeClient({ initialData }: HomeClientProps = {}) {
  const coursesQuery = useCourses(false, {
    initialData: initialData?.courses,
    scope: "preview",
    enabled: !initialData?.courses,
  });
  const postsQuery = useBlogPosts(false, {
    initialData: initialData?.posts,
    scope: "preview",
    enabled: !initialData?.posts,
  });
  const courses = coursesQuery.data ?? [];
  const blogPosts = postsQuery.data ?? [];
  const { data: gallery = [] } = usePublicGallery({
    initialData: initialData?.gallery?.length ? initialData.gallery : undefined,
    enabled: !initialData?.gallery?.length,
  });

  const home = { ...DEFAULT_HOME, ...initialData?.home };
  const config = { ...DEFAULT_CONFIG, ...initialData?.config };
  const searchParams = useSearchParams();
  const router = useRouter();

  // Modal states derived from URL
  const modalType = searchParams.get("modal");
  const isCalendarOpen = modalType === "calendar";
  const isReaderOpen = modalType === "reader";
  const isGalleryOpen = modalType === "gallery";

  // New Modal types for Course and Blog
  const isCourseOpen = modalType === "course";
  const isBlogOpen = modalType === "blog";
  const isPrivacyOpen = modalType === "privacy";
  const isTermsOpen = modalType === "terms";
  const legalType = isPrivacyOpen ? "privacy" : isTermsOpen ? "terms" : null;

  const fullCourses = useCourses(false, {
    scope: "list",
    enabled: isCalendarOpen || isCourseOpen,
  });
  const fullPosts = useBlogPosts(false, {
    scope: "list",
    enabled: isBlogOpen || isReaderOpen,
  });
  const modalCourses = fullCourses.data ?? courses;
  const modalPosts = fullPosts.data ?? blogPosts;

  // Item IDs
  const articleId = searchParams.get("articleId");
  const courseId = searchParams.get("courseId");
  const postId = searchParams.get("postId");

  // Resolve selections
  const selectedArticle = articleId
    ? modalPosts.find((p: any) => String(p.id) === String(articleId))
    : null;
  const selectedCourse = courseId
    ? modalCourses.find((c: any) => String(c.id) === String(courseId))
    : null;
  const selectedPost = postId
    ? modalPosts.find((p: any) => String(p.id) === String(postId))
    : null;

  const closeModals = () => {
    router.push("/", { scroll: false });
  };

  const openModal = (name: string) => {
    router.push(`/?modal=${name}`, { scroll: false });
  };

  const selectCourse = (course: any) => {
    router.push(`/curso/${course.slug || course.id}`);
  };

  const selectPost = (post: any) => {
    if (post.type === "library") {
      router.push(`/?modal=reader&articleId=${post.id}`, { scroll: false });
    } else {
      router.push(`/?modal=blog&postId=${post.id}`, { scroll: false });
    }
  };

  return (
    <div className="fv-art-site bg-paper min-h-screen flex flex-col font-sans text-primary overflow-hidden fx-grain">
      <ScrollProgressBar />
      <AlertBar />
      <Navbar />

      <div id="home-content" tabIndex={-1} className="outline-none">
        <HeroSection content={home} config={config} />

        <Reveal variant="medium">
          <CoursesSection
            courses={courses.slice(0, 3)}
            loading={coursesQuery.isPending}
            error={coursesQuery.isError}
            onRetry={() => {
              void coursesQuery.refetch();
            }}
            content={home}
            onOpenCalendar={() => openModal("calendar")}
            onSelectCourse={selectCourse}
          />
        </Reveal>

        <Reveal variant="medium">
          <BlogSection
            content={home}
            blogPosts={blogPosts}
            loading={postsQuery.isPending}
            error={postsQuery.isError}
            onRetry={() => {
              void postsQuery.refetch();
            }}
            onSelectPost={selectPost}
          />
        </Reveal>

        <Reveal variant="soft">
          <FAQSection content={home} />
        </Reveal>

        <Reveal variant="soft">
          <InstagramSection />
        </Reveal>
      </div>

      <Footer />

      {/* MODALS */}

      <CourseModal
        isOpen={isCourseOpen}
        onClose={closeModals}
        course={selectedCourse}
      />

      <BlogPostModal
        isOpen={isBlogOpen}
        onClose={closeModals}
        post={selectedPost}
      />

      <PDFReader
        isOpen={isReaderOpen}
        onClose={closeModals}
        article={selectedArticle}
      />
      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={closeModals}
        courses={modalCourses}
      />
      <GalleryModal
        isOpen={isGalleryOpen}
        onClose={closeModals}
        gallery={gallery}
      />
      <LegalModal isOpen={!!legalType} onClose={closeModals} type={legalType} />
    </div>
  );
}
