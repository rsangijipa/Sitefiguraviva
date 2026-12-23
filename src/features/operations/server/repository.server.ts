import "server-only";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import type {
  CourseSignupRow,
  FinanceChargeRow,
} from "@/infrastructure/supabase/database.types";
import { readCourseAgenda } from "@/features/courses/domain/course-agenda";
import { todayInBrazil } from "@/features/courses/domain/course-timeline";
import { addDays } from "../domain/finance";
import { buildContactList, type MessageLogEntry } from "../domain/messages";
import { signupFieldsSchema, type SignupField } from "../domain/signup-fields";
import type { Charge, Expense, MessageTemplate, Signup } from "../domain/types";

const PAGE = 1000;

/**
 * O PostgREST corta respostas em 1000 linhas sem avisar. Em um financeiro isso
 * viraria um total errado, então a leitura segue até a última página.
 */
async function readAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

const mapSignup = (row: CourseSignupRow): Signup => ({
  id: row.id,
  courseId: row.course_id,
  courseTitle: row.course_title,
  fullName: row.full_name,
  phone: row.phone,
  email: row.email,
  profession: row.profession,
  city: row.city,
  message: row.message,
  answers: row.answers ?? [],
  status: row.status,
  adminNotes: row.admin_notes,
  source: row.source,
  createdAt: row.created_at,
});

const mapCharge = (row: FinanceChargeRow): Charge => ({
  id: row.id,
  signupId: row.signup_id,
  payerName: row.payer_name,
  payerPhone: row.payer_phone,
  description: row.description,
  installmentNumber: row.installment_number,
  installmentCount: row.installment_count,
  amountCents: row.amount_cents,
  dueDate: row.due_date,
  status: row.status,
  paidOn: row.paid_on,
  paymentMethod: row.payment_method,
});

export async function listSignups(): Promise<Signup[]> {
  const db = createSupabaseServiceClient();
  const rows = await readAll<CourseSignupRow>((from, to) =>
    db
      .from("course_signups")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return rows.map(mapSignup);
}

export async function listCharges(): Promise<Charge[]> {
  const db = createSupabaseServiceClient();
  const rows = await readAll<FinanceChargeRow>((from, to) =>
    db
      .from("finance_charges")
      .select("*")
      .order("due_date")
      .order("id")
      .range(from, to),
  );
  return rows.map(mapCharge);
}

export async function listExpenses(): Promise<Expense[]> {
  const db = createSupabaseServiceClient();
  const rows = await readAll((from, to) =>
    db
      .from("finance_expenses")
      .select("id,description,category,amount_cents,spent_on")
      .order("spent_on", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    id: row.id,
    description: row.description,
    category: row.category,
    amountCents: row.amount_cents,
    spentOn: row.spent_on,
  }));
}

export async function listTemplates(): Promise<MessageTemplate[]> {
  const { data, error } = await createSupabaseServiceClient()
    .from("message_templates")
    .select("id,kind,title,body")
    .order("created_at");
  if (error) throw error;
  return data ?? [];
}

async function listMessageLog(): Promise<MessageLogEntry[]> {
  const db = createSupabaseServiceClient();
  const rows = await readAll((from, to) =>
    db
      .from("message_log")
      .select("reference_key,opened_at")
      .order("opened_at", { ascending: false })
      .order("id")
      .range(from, to),
  );
  return rows.map((row) => ({
    referenceKey: row.reference_key,
    openedOn: todayInBrazil(new Date(row.opened_at)),
  }));
}

export interface CourseOption {
  id: string;
  title: string;
  totalPriceCents: number | null;
  installments: number | null;
}

async function listCourses() {
  const { data, error } = await createSupabaseServiceClient()
    .from("courses")
    .select("id,title,total_price_cents,installment_count,details")
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listCourseOptions(): Promise<CourseOption[]> {
  return (await listCourses()).map((row) => ({
    id: row.id,
    title: row.title,
    totalPriceCents: row.total_price_cents,
    installments: row.installment_count,
  }));
}

/** Tudo o que a visão geral e a tela de mensagens precisam, lido de uma vez. */
export async function loadDailyOverview() {
  const today = todayInBrazil();
  const [signups, charges, expenses, log, courses] = await Promise.all([
    listSignups(),
    listCharges(),
    listExpenses(),
    listMessageLog(),
    listCourses(),
  ]);
  const horizon = addDays(today, 7);
  const sessionsByCourse = Object.fromEntries(
    courses.map((course) => [
      course.id,
      (
        readCourseAgenda(
          (course.details as Record<string, unknown> | null)?.agenda,
        )?.sessions ?? []
      ).filter((session) => session.date >= today && session.date <= horizon),
    ]),
  );
  return {
    today,
    signups,
    charges,
    expenses,
    contacts: buildContactList({
      signups,
      charges,
      sessionsByCourse,
      log,
      today,
    }),
  };
}

/**
 * Perguntas extras por curso. Fica fora das demais leituras: sem a coluna no
 * banco (migração pendente), o formulário segue só com os campos fixos.
 */
export async function loadSignupFields(): Promise<
  Record<string, SignupField[]>
> {
  try {
    const { data, error } = await createSupabaseServiceClient()
      .from("courses")
      .select("id, signup_fields");
    if (error) return {};
    return Object.fromEntries(
      (data as unknown as { id: string; signup_fields: unknown }[]).map(
        (row) => [
          row.id,
          signupFieldsSchema.safeParse(row.signup_fields).data ?? [],
        ],
      ),
    );
  } catch {
    return {};
  }
}
