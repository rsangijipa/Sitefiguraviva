import { z } from "zod";

/** Perguntas extras de cada curso. Nome, WhatsApp, e-mail e consentimento são fixos. */
export const FIELD_TYPES = {
  text: "Resposta curta",
  textarea: "Resposta longa",
  date: "Data",
  single: "Escolher uma opção",
  multiple: "Marcar várias opções",
  notice: "Aviso para a pessoa confirmar",
} as const;
export type FieldType = keyof typeof FIELD_TYPES;

export const hasOptions = (type: FieldType) =>
  type === "single" || type === "multiple";

const fieldSchema = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9-]{1,40}$/),
    type: z.enum(Object.keys(FIELD_TYPES) as [FieldType, ...FieldType[]]),
    label: z.string().trim().min(1, "Escreva a pergunta.").max(300),
    help: z.string().trim().max(2000).default(""),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(300)).max(30),
    allowOther: z.boolean(),
  })
  .refine((field) => !hasOptions(field.type) || field.options.length > 0, {
    message: "Adicione ao menos uma opção.",
  });

export const signupFieldsSchema = z
  .array(fieldSchema)
  .max(40, "No máximo 40 perguntas.")
  .refine(
    (fields) => new Set(fields.map((field) => field.id)).size === fields.length,
    { message: "Perguntas repetidas." },
  );

export type SignupField = z.infer<typeof fieldSchema>;
export interface SignupAnswer {
  label: string;
  value: string;
}

/** Lê o que veio do formulário. Nunca confia em opções ou obrigatoriedade do navegador. */
export function collectAnswers(
  fields: SignupField[],
  raw: Record<string, string | string[]>,
) {
  const answers: SignupAnswer[] = [];
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const values = [raw[field.id] ?? []]
      .flat()
      .map((value) => value.trim())
      .filter(Boolean);
    if (!values.length) {
      if (field.required)
        errors[field.id] =
          field.type === "notice"
            ? "Confirme para continuar."
            : "Responda esta pergunta.";
      continue;
    }
    if (values.join("; ").length > 2000) {
      errors[field.id] = "Resposta longa demais.";
      continue;
    }
    const outside = hasOptions(field.type)
      ? values.filter((value) => !field.options.includes(value))
      : [];
    if (
      outside.length > (field.allowOther ? 1 : 0) ||
      (field.type !== "multiple" && values.length > 1)
    ) {
      errors[field.id] = "Escolha uma das opções.";
      continue;
    }
    answers.push({
      label: field.label,
      value: field.type === "notice" ? "Ciente" : values.join("; "),
    });
  }
  return { answers, errors };
}
