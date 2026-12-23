"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/server";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import { logAudit } from "@/lib/audit";
import { toWhatsAppNumber } from "@/lib/whatsapp";
import { signupFieldsSchema } from "@/features/operations/domain/signup-fields";
import {
  buildInstallments,
  isCivilDate,
} from "@/features/operations/domain/finance";
import { unknownFields } from "@/features/operations/domain/messages";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  TEMPLATE_KINDS,
} from "@/features/operations/domain/types";

export interface OperationResult {
  success: boolean;
  error?: string;
}

const uuid = z.string().uuid();
const day = z.string().refine(isCivilDate, "Informe uma data válida.");
const cents = z
  .number()
  .int()
  .positive("Informe um valor maior que zero.")
  .max(100_000_000, "Valor alto demais.");
const phone = z
  .string()
  .max(40)
  .refine((value) => toWhatsAppNumber(value) !== null, {
    message: "Informe o telefone com DDD.",
  });

const KNOWN_ERRORS: Record<string, string> = {
  "Signup already decided":
    "Esta inscrição já mudou de situação. Atualize a página.",
  "Signup not found": "Inscrição não encontrada. Atualize a página.",
  "Signup has payments":
    "Há pagamentos recebidos nesta inscrição. Cancele a inscrição em vez de excluir.",
  "Charge changed": "Esta cobrança já mudou de situação. Atualize a página.",
  "Charge not found": "Cobrança não encontrada. Atualize a página.",
  "Installments do not match total":
    "A soma das parcelas não bate com o total.",
};

class OperationError extends Error {}

function check(error: { message: string; code?: string } | null) {
  if (!error) return;
  if (error.code === "23505")
    throw new OperationError(
      "Já existe um registro igual ativo para esta pessoa e curso.",
    );
  if (KNOWN_ERRORS[error.message])
    throw new OperationError(KNOWN_ERRORS[error.message]);
  throw new Error(error.code || error.message);
}

/** Exige administração, traduz erros e registra a ação no histórico. */
async function run(
  action: string,
  target: { collection: string; id: string },
  work: (actorId: string) => Promise<void>,
): Promise<OperationResult> {
  // Fora do try: o redirecionamento de quem não é admin precisa se propagar.
  const actor = await requireAdmin();
  try {
    await work(actor.uid);
  } catch (error) {
    if (error instanceof OperationError)
      return { success: false, error: error.message };
    if (error instanceof z.ZodError)
      return {
        success: false,
        error: error.issues[0]?.message ?? "Confira os dados.",
      };
    console.error(
      `[operations] ${action} failed`,
      error instanceof Error ? error.message : "unknown",
    );
    return {
      success: false,
      error: "Não foi possível salvar. Tente novamente.",
    };
  }
  await logAudit({
    action,
    actor: { uid: actor.uid, email: actor.email ?? undefined },
    target,
  });
  for (const path of [
    "/admin",
    "/admin/inscricoes",
    "/admin/financeiro",
    "/admin/mensagens",
  ])
    revalidatePath(path);
  return { success: true };
}

const db = () => createSupabaseServiceClient();

const plan = (total: number, count: number, firstDueDate: string) => {
  try {
    return buildInstallments(total, count, firstDueDate).map(
      ({ dueDate, amountCents }) => ({ dueDate, amountCents }),
    );
  } catch (error) {
    throw new OperationError(
      error instanceof Error ? error.message : "Confira as parcelas.",
    );
  }
};

const paymentSchema = z.object({
  totalCents: cents,
  installments: z.number().int().min(1).max(60),
  firstDueDate: day,
});

export async function confirmSignup(
  id: string,
  payment: z.infer<typeof paymentSchema> | null,
) {
  return run(
    "SIGNUP_CONFIRMED",
    { collection: "course_signups", id },
    async (actor) => {
      const parsed = payment ? paymentSchema.parse(payment) : null;
      const { error } = await db().rpc("confirm_course_signup", {
        p_actor: actor,
        p_signup: uuid.parse(id),
        p_total_cents: parsed?.totalCents ?? 0,
        p_installments: parsed
          ? plan(parsed.totalCents, parsed.installments, parsed.firstDueDate)
          : [],
      });
      check(error);
    },
  );
}

export async function changeSignupStatus(
  id: string,
  status: "nova" | "em_contato" | "cancelada",
) {
  return run(
    "SIGNUP_STATUS_CHANGED",
    { collection: "course_signups", id },
    async (actor) => {
      const { error } = await db().rpc("set_course_signup_status", {
        p_actor: actor,
        p_signup: uuid.parse(id),
        p_status: z.enum(["nova", "em_contato", "cancelada"]).parse(status),
      });
      check(error);
    },
  );
}

export async function deleteSignup(id: string) {
  return run(
    "SIGNUP_DELETED",
    { collection: "course_signups", id },
    async (actor) => {
      const { error } = await db().rpc("delete_course_signup", {
        p_actor: actor,
        p_signup: uuid.parse(id),
      });
      check(error);
    },
  );
}

export async function saveSignupNotes(id: string, notes: string) {
  return run(
    "SIGNUP_NOTES_SAVED",
    { collection: "course_signups", id },
    async () => {
      const { error } = await db()
        .from("course_signups")
        .update({
          admin_notes: z.string().trim().max(4000).parse(notes) || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", uuid.parse(id));
      check(error);
    },
  );
}

const manualSignupSchema = z.object({
  courseId: z.string().min(1, "Escolha o curso.").max(200),
  fullName: z.string().trim().min(3, "Informe o nome completo.").max(200),
  phone,
  email: z.union([
    z.literal(""),
    z.string().trim().max(254).email("Confira o e-mail."),
  ]),
});

/** Para quem se inscreveu por WhatsApp, telefone ou pessoalmente. */
export async function addManualSignup(
  input: z.infer<typeof manualSignupSchema>,
) {
  return run(
    "SIGNUP_ADDED",
    { collection: "course_signups", id: "manual" },
    async () => {
      const data = manualSignupSchema.parse(input);
      const course = await db()
        .from("courses")
        .select("title")
        .eq("id", data.courseId)
        .maybeSingle();
      check(course.error);
      if (!course.data) throw new OperationError("Curso não encontrado.");
      const { error } = await db()
        .from("course_signups")
        .insert({
          course_id: data.courseId,
          course_title: course.data.title,
          full_name: data.fullName.replace(/\s+/g, " "),
          phone: `+${toWhatsAppNumber(data.phone)}`,
          email: data.email.toLowerCase() || null,
          source: "manual",
          status: "em_contato",
        });
      check(error);
    },
  );
}

const chargeSchema = paymentSchema.extend({
  payerName: z.string().trim().min(1, "Informe quem vai pagar.").max(200),
  payerPhone: z.union([z.literal(""), phone]),
  description: z.string().trim().min(1, "Informe a descrição.").max(300),
});

/** Cobrança avulsa: supervisão, venda de livro ou curso anterior ao site. */
export async function createCharge(input: z.infer<typeof chargeSchema>) {
  return run(
    "CHARGE_CREATED",
    { collection: "finance_charges", id: "manual" },
    async (actor) => {
      const data = chargeSchema.parse(input);
      const { error } = await db().rpc("create_finance_charges", {
        p_actor: actor,
        p_signup: null,
        p_payer: data.payerName,
        p_phone: data.payerPhone
          ? `+${toWhatsAppNumber(data.payerPhone)}`
          : null,
        p_description: data.description,
        p_total_cents: data.totalCents,
        p_installments: plan(
          data.totalCents,
          data.installments,
          data.firstDueDate,
        ),
      });
      check(error);
    },
  );
}

/** Cria as parcelas de quem foi confirmado sem cobrança. */
export async function createSignupCharges(
  signupId: string,
  payment: z.infer<typeof paymentSchema>,
) {
  return run(
    "SIGNUP_CHARGES_CREATED",
    { collection: "course_signups", id: signupId },
    async (actor) => {
      const id = uuid.parse(signupId);
      const data = paymentSchema.parse(payment);
      const signup = await db()
        .from("course_signups")
        .select("full_name,phone,course_title,status")
        .eq("id", id)
        .maybeSingle();
      check(signup.error);
      if (!signup.data)
        throw new OperationError(KNOWN_ERRORS["Signup not found"]);
      if (signup.data.status !== "confirmada")
        throw new OperationError(
          "Confirme a inscrição antes de criar parcelas.",
        );
      const existing = await db()
        .from("finance_charges")
        .select("id")
        .eq("signup_id", id)
        .neq("status", "cancelada")
        .limit(1);
      check(existing.error);
      if (existing.data?.length)
        throw new OperationError(
          "Esta inscrição já tem parcelas. Atualize a página.",
        );
      const { error } = await db().rpc("create_finance_charges", {
        p_actor: actor,
        p_signup: id,
        p_payer: signup.data.full_name,
        p_phone: signup.data.phone,
        p_description: signup.data.course_title,
        p_total_cents: data.totalCents,
        p_installments: plan(
          data.totalCents,
          data.installments,
          data.firstDueDate,
        ),
      });
      check(error);
    },
  );
}

const chargeCommand = z.discriminatedUnion("command", [
  z.object({
    command: z.literal("pay"),
    paidOn: day,
    method: z.enum(PAYMENT_METHODS),
  }),
  z.object({ command: z.literal("undo") }),
  z.object({ command: z.literal("cancel") }),
  z.object({ command: z.literal("edit"), amountCents: cents, dueDate: day }),
]);

export async function updateCharge(
  id: string,
  input: z.infer<typeof chargeCommand>,
) {
  return run(
    `CHARGE_${String(input?.command).toUpperCase().slice(0, 20)}`,
    { collection: "finance_charges", id },
    async (actor) => {
      const data = chargeCommand.parse(input);
      const { error } = await db().rpc("set_finance_charge", {
        p_actor: actor,
        p_charge: uuid.parse(id),
        p_command: data.command,
        ...(data.command === "pay"
          ? { p_paid_on: data.paidOn, p_method: data.method }
          : {}),
        ...(data.command === "edit"
          ? { p_amount_cents: data.amountCents, p_due_date: data.dueDate }
          : {}),
      });
      check(error);
    },
  );
}

const expenseSchema = z.object({
  description: z.string().trim().min(1, "Informe a descrição.").max(300),
  category: z.enum(EXPENSE_CATEGORIES),
  amountCents: cents,
  spentOn: day,
});

export async function addExpense(input: z.infer<typeof expenseSchema>) {
  return run(
    "EXPENSE_ADDED",
    { collection: "finance_expenses", id: "new" },
    async () => {
      const data = expenseSchema.parse(input);
      const { error } = await db().from("finance_expenses").insert({
        description: data.description,
        category: data.category,
        amount_cents: data.amountCents,
        spent_on: data.spentOn,
      });
      check(error);
    },
  );
}

export async function deleteExpense(id: string) {
  return run(
    "EXPENSE_DELETED",
    { collection: "finance_expenses", id },
    async () => {
      const { error } = await db()
        .from("finance_expenses")
        .delete()
        .eq("id", uuid.parse(id));
      check(error);
    },
  );
}

const templateSchema = z
  .object({
    id: uuid.optional(),
    kind: z.enum(TEMPLATE_KINDS),
    title: z.string().trim().min(1, "Dê um nome ao modelo.").max(120),
    body: z.string().trim().min(1, "Escreva a mensagem.").max(1500),
  })
  .superRefine((value, context) => {
    const unknown = unknownFields(value.body, value.kind);
    if (unknown.length)
      context.addIssue({
        code: "custom",
        message: `Este modelo não preenche ${unknown.map((name) => `{${name}}`).join(", ")}. Use só os campos indicados.`,
      });
  });

export async function saveTemplate(input: z.infer<typeof templateSchema>) {
  return run(
    "TEMPLATE_SAVED",
    { collection: "message_templates", id: input?.id ?? "new" },
    async () => {
      const data = templateSchema.parse(input);
      if (data.id) {
        const { error } = await db()
          .from("message_templates")
          .update({
            title: data.title,
            body: data.body,
            updated_at: new Date().toISOString(),
          })
          .eq("id", data.id)
          .eq("kind", data.kind);
        check(error);
        return;
      }
      if (data.kind !== "livre")
        throw new OperationError("Este modelo já existe. Edite o atual.");
      const { error } = await db()
        .from("message_templates")
        .insert({ kind: data.kind, title: data.title, body: data.body });
      check(error);
    },
  );
}

export async function deleteTemplate(id: string) {
  return run(
    "TEMPLATE_DELETED",
    { collection: "message_templates", id },
    async () => {
      const { error } = await db()
        .from("message_templates")
        .delete()
        .eq("id", uuid.parse(id))
        .eq("kind", "livre");
      check(error);
    },
  );
}

const logSchema = z.object({
  referenceKey: z.string().min(1).max(200),
  signupId: uuid.nullable(),
  chargeId: uuid.nullable(),
});

/** Registra que o WhatsApp foi aberto; quem envia é a pessoa, no aplicativo. */
export async function registerMessageOpened(input: z.infer<typeof logSchema>) {
  return run(
    "WHATSAPP_OPENED",
    {
      collection: "message_log",
      id: String(input?.referenceKey).slice(0, 200),
    },
    async (actor) => {
      const data = logSchema.parse(input);
      const { error } = await db().from("message_log").insert({
        reference_key: data.referenceKey,
        signup_id: data.signupId,
        charge_id: data.chargeId,
        opened_by: actor,
      });
      check(error);
      // O primeiro contato já muda a inscrição de "nova" para "em contato".
      if (data.signupId && data.referenceKey.startsWith("boas_vindas:")) {
        const moved = await db()
          .from("course_signups")
          .update({
            status: "em_contato",
            updated_at: new Date().toISOString(),
          })
          .eq("id", data.signupId)
          .eq("status", "nova");
        check(moved.error);
      }
    },
  );
}

export async function saveSignupFields(courseId: string, fields: unknown) {
  return run(
    "SIGNUP_FIELDS_SAVED",
    { collection: "courses", id: courseId },
    async () => {
      const { error } = await db()
        .from("courses")
        .update({ signup_fields: signupFieldsSchema.parse(fields) } as never)
        .eq("id", z.string().min(1).max(200).parse(courseId));
      // Coluna inexistente: a atualização do banco ainda não foi aplicada.
      if (error?.code === "42703" || error?.code === "PGRST204")
        throw new OperationError(
          "O banco ainda não foi atualizado para guardar perguntas.",
        );
      check(error);
    },
  );
}
