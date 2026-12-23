export const SIGNUP_STATUSES = [
  "nova",
  "em_contato",
  "confirmada",
  "cancelada",
] as const;
export type SignupStatus = (typeof SIGNUP_STATUSES)[number];
export const SIGNUP_STATUS_LABEL: Record<SignupStatus, string> = {
  nova: "Nova",
  em_contato: "Em contato",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
};

export interface Signup {
  id: string;
  courseId: string | null;
  courseTitle: string;
  fullName: string;
  phone: string;
  email: string | null;
  profession: string | null;
  city: string | null;
  message: string | null;
  answers?: { label: string; value: string }[];
  status: SignupStatus;
  adminNotes: string | null;
  source: "site" | "manual";
  createdAt: string;
}

export type ChargeStatus = "pendente" | "paga" | "cancelada";

export const PAYMENT_METHODS = [
  "Pix",
  "Dinheiro",
  "Transferência",
  "Cartão",
  "Boleto",
  "Outro",
] as const;

export interface Charge {
  id: string;
  signupId: string | null;
  payerName: string;
  payerPhone: string | null;
  description: string;
  installmentNumber: number;
  installmentCount: number;
  amountCents: number;
  /** YYYY-MM-DD */
  dueDate: string;
  status: ChargeStatus;
  paidOn: string | null;
  paymentMethod: string | null;
}

export const EXPENSE_CATEGORIES = [
  "Aluguel e estrutura",
  "Professores e convidados",
  "Material",
  "Divulgação",
  "Impostos e taxas",
  "Outros",
] as const;

export interface Expense {
  id: string;
  description: string;
  category: string;
  amountCents: number;
  /** YYYY-MM-DD */
  spentOn: string;
}

export const TEMPLATE_KINDS = [
  "boas_vindas",
  "vencimento",
  "atraso",
  "lembrete",
  "livre",
] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];
export const TEMPLATE_KIND_LABEL: Record<TemplateKind, string> = {
  boas_vindas: "Boas-vindas",
  vencimento: "Vencimento próximo",
  atraso: "Pagamento em atraso",
  lembrete: "Lembrete de encontro",
  livre: "Mensagem livre",
};

export interface MessageTemplate {
  id: string;
  kind: TemplateKind;
  title: string;
  body: string;
}
