import type { CourseSession } from "@/features/courses/domain/course-agenda";
import { addDays, formatDay, formatMoney } from "./finance";
import type { Charge, MessageTemplate, Signup, TemplateKind } from "./types";

export const TEMPLATE_FIELDS = [
  "nome",
  "curso",
  "valor",
  "parcela",
  "vencimento",
  "data_encontro",
  "horario",
] as const;
export type TemplateField = (typeof TEMPLATE_FIELDS)[number];
export type TemplateValues = Partial<Record<TemplateField, string>>;

/** Campos que cada tipo de mensagem consegue preencher. */
export const FIELDS_BY_KIND: Record<TemplateKind, TemplateField[]> = {
  boas_vindas: ["nome", "curso"],
  vencimento: ["nome", "curso", "valor", "parcela", "vencimento"],
  atraso: ["nome", "curso", "valor", "parcela", "vencimento"],
  lembrete: ["nome", "curso", "data_encontro", "horario"],
  livre: ["nome", "curso"],
};

export function unknownFields(body: string, kind: TemplateKind): string[] {
  const allowed = new Set<string>(FIELDS_BY_KIND[kind]);
  return [
    ...new Set(
      [...body.matchAll(/\{([^{}]*)\}/g)]
        .map((match) => match[1])
        .filter((name) => !allowed.has(name)),
    ),
  ];
}

export function renderTemplate(body: string, values: TemplateValues): string {
  return body.replace(
    /\{([a-z_]+)\}/g,
    (match, name) => values[name as TemplateField] ?? match,
  );
}

export const firstName = (fullName: string) =>
  fullName.trim().split(/\s+/)[0] ?? "";

export interface MessageLogEntry {
  referenceKey: string;
  /** YYYY-MM-DD no fuso do Brasil */
  openedOn: string;
}

export interface Contact {
  /** Identifica o motivo do contato; evita sugerir a mesma mensagem duas vezes. */
  referenceKey: string;
  kind: Exclude<TemplateKind, "livre">;
  signupId: string | null;
  chargeId: string | null;
  name: string;
  phone: string | null;
  reason: string;
  values: TemplateValues;
}

export const DUE_SOON_DAYS = 3;
export const SESSION_REMINDER_DAYS = 2;
export const OVERDUE_REPEAT_DAYS = 7;

const KIND_ORDER: Record<Contact["kind"], number> = {
  lembrete: 0,
  atraso: 1,
  vencimento: 2,
  boas_vindas: 3,
};

/** Quem a Lilian precisa contatar hoje, do mais urgente ao menos urgente. */
export function buildContactList(input: {
  signups: Signup[];
  charges: Charge[];
  sessionsByCourse: Record<string, CourseSession[]>;
  log: MessageLogEntry[];
  today: string;
}): Contact[] {
  const { signups, charges, sessionsByCourse, log, today } = input;
  const lastOpened = new Map<string, string>();
  for (const entry of log) {
    const previous = lastOpened.get(entry.referenceKey);
    if (!previous || previous < entry.openedOn)
      lastOpened.set(entry.referenceKey, entry.openedOn);
  }
  const signupById = new Map(signups.map((signup) => [signup.id, signup]));
  const contacts: Contact[] = [];

  for (const signup of signups) {
    const key = `boas_vindas:${signup.id}`;
    if (signup.status === "nova" && !lastOpened.has(key))
      contacts.push({
        referenceKey: key,
        kind: "boas_vindas",
        signupId: signup.id,
        chargeId: null,
        name: signup.fullName,
        phone: signup.phone,
        reason: `Nova inscrição em ${signup.courseTitle}`,
        values: { nome: firstName(signup.fullName), curso: signup.courseTitle },
      });

    if (signup.status !== "confirmada" || !signup.courseId) continue;
    const limit = addDays(today, SESSION_REMINDER_DAYS);
    const next = (sessionsByCourse[signup.courseId] ?? [])
      .filter((session) => session.date >= today && session.date <= limit)
      .sort((a, b) =>
        `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`),
      )[0];
    const reminderKey = next && `lembrete:${signup.id}:${next.date}`;
    if (next && reminderKey && !lastOpened.has(reminderKey))
      contacts.push({
        referenceKey: reminderKey,
        kind: "lembrete",
        signupId: signup.id,
        chargeId: null,
        name: signup.fullName,
        phone: signup.phone,
        reason: `Encontro em ${formatDay(next.date)}, às ${next.startTime}`,
        values: {
          nome: firstName(signup.fullName),
          curso: signup.courseTitle,
          data_encontro: formatDay(next.date),
          horario: next.startTime,
        },
      });
  }

  for (const charge of charges) {
    if (charge.status !== "pendente") continue;
    const overdue = charge.dueDate < today;
    if (!overdue && charge.dueDate > addDays(today, DUE_SOON_DAYS)) continue;
    const kind = overdue ? "atraso" : "vencimento";
    const key = `${kind}:${charge.id}`;
    const last = lastOpened.get(key);
    if (last && (!overdue || last > addDays(today, -OVERDUE_REPEAT_DAYS)))
      continue;
    const signup = charge.signupId
      ? signupById.get(charge.signupId)
      : undefined;
    contacts.push({
      referenceKey: key,
      kind,
      signupId: charge.signupId,
      chargeId: charge.id,
      name: charge.payerName,
      phone: charge.payerPhone,
      reason: `${formatMoney(charge.amountCents)} ${overdue ? "venceu" : "vence"} em ${formatDay(charge.dueDate)}`,
      values: {
        nome: firstName(charge.payerName),
        curso: signup?.courseTitle ?? charge.description,
        valor: formatMoney(charge.amountCents),
        parcela: `${charge.installmentNumber} de ${charge.installmentCount}`,
        vencimento: formatDay(charge.dueDate),
      },
    });
  }

  return contacts.sort(
    (a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.name.localeCompare(b.name, "pt-BR"),
  );
}

export function templateFor(
  templates: MessageTemplate[],
  kind: TemplateKind,
): MessageTemplate | undefined {
  return templates.find((template) => template.kind === kind);
}
