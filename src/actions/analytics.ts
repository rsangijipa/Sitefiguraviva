"use server";

import { verifySession } from "@/lib/auth/server";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import type {
  StudentAnalytics,
  CourseAnalytics,
  PlatformAnalytics,
} from "@/types/analytics";

async function getAuthContext() {
  const session = await verifySession();
  if (!session) return null;
  return {
    uid: session.uid,
    email: session.email,
    role: session.role || "student",
    admin: session.isAdmin,
  };
}

function progressFromSummary(summary: unknown) {
  const data = (summary || {}) as {
    completedLessonsCount?: number;
    totalLessons?: number;
    percent?: number;
  };
  return {
    completedLessons: data.completedLessonsCount || 0,
    totalLessons: data.totalLessons || 0,
    progressPercentage: data.percent || 0,
  };
}

/**
 * Get student analytics for a specific course
 */
export async function getStudentAnalytics(courseId: string) {
  const claims = await getAuthContext();
  if (!claims) return { error: "Unauthorized" };

  if (claims.role !== "admin" && claims.admin !== true) {
    return { error: "Forbidden: Admins only" };
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { data: enrollments, error } = await supabase
      .from("enrollments")
      .select(
        "user_id,user_name,enrolled_at,last_accessed_at,progress_summary,status",
      )
      .eq("course_id", courseId);
    if (error) throw error;

    const studentsAnalytics: StudentAnalytics[] = [];

    for (const enrollment of enrollments || []) {
      if (!enrollment.user_id) continue;
      const [{ data: profile }, { data: submissions }, { data: certificate }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("display_name,email")
            .eq("id", enrollment.user_id)
            .maybeSingle(),
          supabase
            .from("assessment_submissions")
            .select("percentage,passed,status")
            .eq("course_id", courseId)
            .eq("user_id", enrollment.user_id),
          supabase
            .from("certificates")
            .select("id")
            .eq("course_id", courseId)
            .eq("user_id", enrollment.user_id)
            .limit(1)
            .maybeSingle(),
        ]);

      const graded = (submissions || []).filter(
        (row) => row.status === "graded",
      );
      const completedAssessments = graded.length;
      const totalScore = graded.reduce(
        (sum, row) => sum + (row.percentage || 0),
        0,
      );
      const passedAssessments = graded.filter((row) => row.passed).length;
      const progress = progressFromSummary(enrollment.progress_summary);

      studentsAnalytics.push({
        userId: enrollment.user_id,
        userName:
          profile?.display_name ||
          enrollment.user_name ||
          profile?.email ||
          "Anônimo",
        userEmail: profile?.email || "",
        courseId,
        courseName: "",
        enrolledAt: enrollment.enrolled_at,
        lastActive: enrollment.last_accessed_at || undefined,
        totalLessons: progress.totalLessons,
        completedLessons: progress.completedLessons,
        progressPercentage: progress.progressPercentage,
        totalAssessments: (submissions || []).length,
        completedAssessments,
        averageScore:
          completedAssessments > 0 ? totalScore / completedAssessments : 0,
        passedAssessments,
        failedAssessments: completedAssessments - passedAssessments,
        totalTimeSpent: 0,
        isComplete:
          enrollment.status === "completed" ||
          progress.progressPercentage >= 100,
        certificateIssued: Boolean(certificate?.id),
        certificateId: certificate?.id,
      });
    }

    return { students: studentsAnalytics };
  } catch (error) {
    console.error("Get Student Analytics Error:", error);
    return { error: "Erro ao buscar analytics de alunos" };
  }
}

/**
 * Get course analytics overview
 */
export async function getCourseAnalytics(courseId: string) {
  const claims = await getAuthContext();
  if (!claims) return { error: "Unauthorized" };

  if (claims.role !== "admin" && claims.admin !== true) {
    return { error: "Forbidden: Admins only" };
  }

  try {
    const supabase = createSupabaseServiceClient();
    const { data: course, error: courseError } = await supabase
      .from("courses")
      .select("id,title")
      .eq("id", courseId)
      .maybeSingle();
    if (courseError) throw courseError;
    if (!course) return { error: "Curso não encontrado" };

    const { data: enrollments, error: enrollmentError } = await supabase
      .from("enrollments")
      .select("status,last_accessed_at,progress_summary")
      .eq("course_id", courseId);
    if (enrollmentError) throw enrollmentError;

    const totalEnrollments = enrollments?.length || 0;
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    let activeStudents = 0;
    let totalProgress = 0;
    let completedStudents = 0;

    for (const enrollment of enrollments || []) {
      const progress = progressFromSummary(enrollment.progress_summary);
      totalProgress += progress.progressPercentage;
      if (
        enrollment.status === "completed" ||
        progress.progressPercentage >= 100
      ) {
        completedStudents++;
      }
      if (
        enrollment.last_accessed_at &&
        Date.parse(enrollment.last_accessed_at) > thirtyDaysAgo
      ) {
        activeStudents++;
      }
    }

    const { count: totalAssessments } = await supabase
      .from("assessments")
      .select("*", { count: "exact", head: true })
      .eq("course_id", courseId);

    const { data: submissions } = await supabase
      .from("assessment_submissions")
      .select("percentage,passed,status")
      .eq("course_id", courseId)
      .eq("status", "graded");

    const graded = submissions || [];
    const averageAssessmentScore =
      graded.length > 0
        ? graded.reduce((sum, row) => sum + (row.percentage || 0), 0) /
          graded.length
        : 0;
    const assessmentPassRate =
      graded.length > 0
        ? (graded.filter((row) => row.passed).length / graded.length) * 100
        : 0;

    const { count: certificatesIssued } = await supabase
      .from("certificates")
      .select("*", { count: "exact", head: true })
      .eq("course_id", courseId);

    const analytics: CourseAnalytics = {
      courseId,
      courseName: course.title || "Curso",
      totalEnrollments,
      activeStudents,
      inactiveStudents: totalEnrollments - activeStudents,
      averageProgress:
        totalEnrollments > 0 ? totalProgress / totalEnrollments : 0,
      completionRate:
        totalEnrollments > 0 ? (completedStudents / totalEnrollments) * 100 : 0,
      totalAssessments: totalAssessments ?? 0,
      averageAssessmentScore,
      assessmentPassRate,
      certificatesIssued: certificatesIssued ?? 0,
      averageTimePerStudent: 0,
    };

    return { analytics };
  } catch (error) {
    console.error("Get Course Analytics Error:", error);
    return { error: "Erro ao buscar analytics do curso" };
  }
}

/**
 * Get platform-wide analytics
 */
export async function getPlatformAnalytics() {
  const claims = await getAuthContext();
  if (!claims) return { error: "Unauthorized" };

  if (claims.admin !== true && claims.role !== "admin") {
    return { error: "Forbidden: Admins only" };
  }

  try {
    const supabase = createSupabaseServiceClient();
    const [usersRes, coursesRes, enrollmentsRes, certsRes] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("courses").select("*", { count: "exact", head: true }),
      supabase.from("enrollments").select("*", { count: "exact", head: true }),
      supabase.from("certificates").select("*", { count: "exact", head: true }),
    ]);

    if (
      usersRes.error ||
      coursesRes.error ||
      enrollmentsRes.error ||
      certsRes.error
    ) {
      throw (
        usersRes.error ||
        coursesRes.error ||
        enrollmentsRes.error ||
        certsRes.error
      );
    }

    const analytics: PlatformAnalytics = {
      totalUsers: usersRes.count ?? 0,
      totalCourses: coursesRes.count ?? 0,
      totalEnrollments: enrollmentsRes.count ?? 0,
      totalCertificates: certsRes.count ?? 0,
      activeUsers: 0,
      newEnrollments: 0,
      certificatesIssued: certsRes.count ?? 0,
      averageCourseCompletion: 0,
      averageAssessmentScore: 0,
      topCourses: [],
      topStudents: [],
    };
    return { analytics };
  } catch (error) {
    console.error("Get Platform Analytics Error:", error);
    return { error: "Erro ao buscar analytics da plataforma" };
  }
}

/**
 * Track granular student interaction events
 */
const eventTypes = [
  "video_play",
  "video_pause",
  "video_complete",
  "quiz_start",
  "quiz_complete",
  "document_open",
  "page_view",
  "funnel_signup",
  "funnel_enrollment_pending",
  "funnel_enrollment_active",
  "funnel_course_completed",
  "funnel_certificate_issued",
] as const;
export type EventType = (typeof eventTypes)[number];

function safeEventMetadata(metadata: Record<string, unknown>) {
  const payload: Record<string, string | number> = {};
  for (const key of ["courseId", "moduleId", "lessonId", "submissionId"]) {
    const value = metadata?.[key];
    if (typeof value === "string" && /^[A-Za-z0-9_-]{1,200}$/.test(value))
      payload[key] = value;
  }
  if (
    typeof metadata?.currentTime === "number" &&
    Number.isFinite(metadata.currentTime) &&
    metadata.currentTime >= 0
  )
    payload.currentTime = metadata.currentTime;
  return payload;
}

export async function trackEvent(
  type: EventType,
  resourceId: string,
  metadata: Record<string, any> = {},
) {
  try {
    const claims = await getAuthContext();
    if (!claims) return { success: false, error: "Unauthenticated" };
    if (
      !eventTypes.includes(type) ||
      typeof resourceId !== "string" ||
      !/^[A-Za-z0-9_-]{1,200}$/.test(resourceId)
    )
      return { success: false, error: "Evento inválido" };
    const { error } = await createSupabaseServiceClient()
      .from("audit_logs")
      .insert({
        event_type: type,
        actor_user_id: claims.uid,
        target_collection: "analytics",
        target_id: resourceId,
        payload: safeEventMetadata(metadata),
      });
    if (error) throw error;
    return { success: true };
  } catch {
    // Optional telemetry must not interrupt learning or log student content.
    console.error("Analytics event could not be persisted");
    return { success: false, error: "Evento não registrado" };
  }
}

/**
 * Track optional funnel telemetry in the canonical audit log.
 */
export async function trackFunnelEvent(
  type:
    | "funnel_signup"
    | "funnel_enrollment_pending"
    | "funnel_enrollment_active"
    | "funnel_course_completed"
    | "funnel_certificate_issued",
  metadata: Record<string, any> = {},
  explicitUserId?: string,
) {
  try {
    const claims = await getAuthContext();
    if (!claims) return { success: false, error: "Unauthenticated" };

    const actorUid = claims.uid;
    const actorIsAdmin = claims.admin === true || claims.role === "admin";

    const userId = explicitUserId || actorUid;
    if (
      !eventTypes.includes(type) ||
      !type.startsWith("funnel_") ||
      !/^[A-Za-z0-9_-]{1,200}$/.test(userId)
    )
      return { success: false, error: "Evento inválido" };
    if (explicitUserId && explicitUserId !== actorUid && !actorIsAdmin) {
      return { success: false, error: "Forbidden" };
    }

    const { error } = await createSupabaseServiceClient()
      .from("audit_logs")
      .insert({
        event_type: type,
        actor_user_id: actorUid,
        target_collection: "funnel",
        target_id: userId,
        payload: safeEventMetadata(metadata),
      });
    if (error) throw error;
    return { success: true };
  } catch {
    console.error("Funnel event could not be persisted");
    return { success: false, error: "Evento não registrado" };
  }
}
