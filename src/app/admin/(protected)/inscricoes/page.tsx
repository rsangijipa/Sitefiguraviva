import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { todayInBrazil } from "@/features/courses/domain/course-timeline";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import { SignupsClient } from "@/features/operations/components/SignupsClient";
import {
  listCourseOptions,
  listSignups,
  listTemplates,
} from "@/features/operations/server/repository.server";

export const metadata: Metadata = { title: "Inscrições" };
export const dynamic = "force-dynamic";

export default async function SignupsPage() {
  await requireAdmin();
  const loaded = await Promise.all([
    listSignups(),
    listCourseOptions(),
    listTemplates(),
  ]).catch((error: unknown) => ({ error }));
  if (!Array.isArray(loaded))
    return <OperationsUnavailable error={loaded.error} />;
  const [signups, courses, templates] = loaded;
  return (
    <SignupsClient
      signups={signups}
      courses={courses}
      templates={templates}
      today={todayInBrazil()}
    />
  );
}
