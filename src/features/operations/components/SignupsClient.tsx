"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageCircle, Plus } from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { Button } from "@/components/ui/Button";
import { formatPhone } from "@/lib/whatsapp";
import {
  addManualSignup,
  changeSignupStatus,
  confirmSignup,
  deleteSignup,
  saveSignupNotes,
} from "@/app/actions/admin/operations";
import { moneyInput } from "../domain/finance";
import { firstName } from "../domain/messages";
import {
  SIGNUP_STATUS_LABEL,
  SIGNUP_STATUSES,
  type MessageTemplate,
  type Signup,
  type SignupStatus,
} from "../domain/types";
import { describePlan } from "./payment-plan";
import {
  Dialog,
  Empty,
  Field,
  FilterTabs,
  MessageDialog,
  PaymentPreview,
  Pill,
  SelectField,
  TextAreaField,
  useOperation,
} from "./shared";

interface CourseOption {
  id: string;
  title: string;
  totalPriceCents: number | null;
  installments: number | null;
}

const TONE = {
  nova: "amber",
  em_contato: "blue",
  confirmada: "green",
  cancelada: "gray",
} as const;

type Open = {
  kind: "confirm" | "message" | "cancel" | "delete" | "notes";
  signup: Signup;
};

export function SignupsClient({
  signups,
  courses,
  templates,
  today,
}: {
  signups: Signup[];
  courses: CourseOption[];
  templates: MessageTemplate[];
  today: string;
}) {
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<SignupStatus | "abertas">("abertas");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const [adding, setAdding] = useState(false);
  const { pending, run } = useOperation();
  const close = () => setOpen(null);
  // Pelo id: depois de salvar, a janela mostra os dados já atualizados.
  const viewing = signups.find((signup) => signup.id === viewingId);
  const act = (kind: Open["kind"], signup: Signup) => {
    setViewingId(null);
    setOpen({ kind, signup });
  };

  const matches = (signup: Signup, value: typeof filter) =>
    value === "abertas"
      ? signup.status === "nova" || signup.status === "em_contato"
      : signup.status === value;
  const term = search.trim().toLocaleLowerCase("pt-BR");
  const visible = signups.filter(
    (signup) =>
      matches(signup, filter) &&
      (!term ||
        [signup.fullName, signup.courseTitle, signup.phone, signup.email ?? ""]
          .join(" ")
          .toLocaleLowerCase("pt-BR")
          .includes(term)),
  );
  const count = (value: typeof filter) =>
    signups.filter((signup) => matches(signup, value)).length;

  return (
    <AdminPageShell
      title="Inscrições"
      description="Quem se inscreveu pelo site. Converse pelo WhatsApp e, quando estiver tudo certo, confirme para criar as cobranças."
      actions={
        <Button leftIcon={<Plus size={16} />} onClick={() => setAdding(true)}>
          Adicionar inscrição
        </Button>
      }
    >
      <FilterTabs<SignupStatus | "abertas">
        label="Situação"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "abertas", label: "Para tratar", count: count("abertas") },
          ...SIGNUP_STATUSES.map((status) => ({
            value: status,
            label: SIGNUP_STATUS_LABEL[status],
            count: count(status),
          })),
        ]}
      />
      <Field
        label="Buscar"
        type="search"
        placeholder="Nome, curso ou telefone"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {visible.length === 0 ? (
        <Empty>
          {signups.length === 0
            ? "Nenhuma inscrição ainda. Elas aparecem aqui assim que alguém preencher o formulário de um curso com inscrições abertas."
            : "Nenhuma inscrição nesta situação."}
        </Empty>
      ) : (
        <ul className="space-y-2">
          {visible.map((signup) => (
            <li
              key={signup.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-2"
            >
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-bold text-stone-800">
                  {signup.fullName}
                </h2>
                <p className="truncate text-xs font-semibold text-primary">
                  {signup.courseTitle}
                </p>
              </div>
              <Pill tone={TONE[signup.status]}>
                {SIGNUP_STATUS_LABEL[signup.status]}
              </Pill>
              <Button
                variant="outline"
                aria-label={`Abrir inscrição de ${signup.fullName}`}
                onClick={() => setViewingId(signup.id)}
              >
                Abrir
              </Button>
            </li>
          ))}
        </ul>
      )}

      {viewing && (
        <Dialog
          title={viewing.fullName}
          description={viewing.courseTitle}
          onClose={() => setViewingId(null)}
        >
          <Pill tone={TONE[viewing.status]}>
            {SIGNUP_STATUS_LABEL[viewing.status]}
          </Pill>
          <p className="break-words text-sm text-stone-700">
            {[
              formatPhone(viewing.phone),
              viewing.email,
              viewing.profession,
              viewing.city,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="text-xs text-stone-600">
            {viewing.source === "manual" ? "Adicionada" : "Recebida"} em{" "}
            {new Date(viewing.createdAt).toLocaleString("pt-BR", {
              dateStyle: "short",
              timeStyle: "short",
              timeZone: "America/Sao_Paulo",
            })}
          </p>
          {viewing.message && (
            <p className="whitespace-pre-wrap break-words rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
              {viewing.message}
            </p>
          )}
          <section>
            <h3 className="text-sm font-bold text-stone-800">
              Respostas do formulário
            </h3>
            {viewing.answers?.length ? (
              <dl className="mt-2 space-y-2 text-sm text-stone-700">
                {viewing.answers.map((answer, index) => (
                  <div key={index}>
                    <dt className="break-words font-semibold">
                      {answer.label}
                    </dt>
                    <dd className="whitespace-pre-wrap break-words">
                      {answer.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-1 text-sm text-stone-600">
                Sem respostas extras.
              </p>
            )}
            {viewing.courseId && (
              <Link
                href={`/admin/courses/${viewing.courseId}?tab=form`}
                className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
              >
                Editar as perguntas deste curso
              </Link>
            )}
          </section>
          {viewing.adminNotes && (
            <p className="whitespace-pre-wrap break-words text-sm text-stone-700">
              <strong>Anotação:</strong> {viewing.adminNotes}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {(viewing.status === "nova" || viewing.status === "em_contato") && (
              <Button onClick={() => act("confirm", viewing)}>
                Confirmar inscrição
              </Button>
            )}
            {viewing.status !== "cancelada" && (
              <Button
                variant="outline"
                leftIcon={<MessageCircle size={16} />}
                onClick={() => act("message", viewing)}
              >
                WhatsApp
              </Button>
            )}
            <Button variant="ghost" onClick={() => act("notes", viewing)}>
              Anotar
            </Button>
            {viewing.status !== "cancelada" ? (
              <Button variant="ghost" onClick={() => act("cancel", viewing)}>
                Cancelar inscrição
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  isLoading={pending}
                  onClick={() =>
                    run(
                      () => changeSignupStatus(viewing.id, "em_contato"),
                      "Inscrição reaberta.",
                    )
                  }
                >
                  Reabrir
                </Button>
                <Button variant="ghost" onClick={() => act("delete", viewing)}>
                  Excluir dados
                </Button>
              </>
            )}
          </div>
        </Dialog>
      )}

      {adding && (
        <AddDialog courses={courses} onClose={() => setAdding(false)} />
      )}
      {open?.kind === "confirm" && (
        <ConfirmDialog
          signup={open.signup}
          course={courses.find((course) => course.id === open.signup.courseId)}
          today={today}
          onClose={close}
        />
      )}
      {open?.kind === "notes" && (
        <NotesDialog signup={open.signup} onClose={close} />
      )}
      {open?.kind === "message" && (
        <MessageDialog
          name={open.signup.fullName}
          phone={open.signup.phone}
          templates={templates.filter(
            (item) => item.kind === "boas_vindas" || item.kind === "livre",
          )}
          values={{
            nome: firstName(open.signup.fullName),
            curso: open.signup.courseTitle,
          }}
          signupId={open.signup.id}
          chargeId={null}
          targetId={open.signup.id}
          onClose={close}
        />
      )}
      {open?.kind === "cancel" && (
        <Dialog
          title="Cancelar esta inscrição?"
          description={`${open.signup.fullName}, ${open.signup.courseTitle}`}
          onClose={close}
        >
          <p className="text-sm text-stone-700">
            As cobranças em aberto desta inscrição também serão canceladas. O
            que já foi pago continua no financeiro.
          </p>
          <Button
            variant="destructive"
            isLoading={pending}
            onClick={() =>
              run(
                () => changeSignupStatus(open.signup.id, "cancelada"),
                "Inscrição cancelada.",
                close,
              )
            }
          >
            Cancelar inscrição
          </Button>
        </Dialog>
      )}
      {open?.kind === "delete" && (
        <Dialog
          title="Excluir os dados desta pessoa?"
          description={`${open.signup.fullName}, ${open.signup.courseTitle}`}
          onClose={close}
        >
          <p className="text-sm text-stone-700">
            Nome, contato e anotações serão apagados para sempre. Use quando a
            pessoa pedir a exclusão dos dados dela.
          </p>
          <Button
            variant="destructive"
            isLoading={pending}
            onClick={() =>
              run(() => deleteSignup(open.signup.id), "Dados excluídos.", close)
            }
          >
            Excluir para sempre
          </Button>
        </Dialog>
      )}
    </AdminPageShell>
  );
}

function ConfirmDialog({
  signup,
  course,
  today,
  onClose,
}: {
  signup: Signup;
  course?: CourseOption;
  today: string;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [free, setFree] = useState(false);
  const [value, setValue] = useState(
    course?.totalPriceCents ? moneyInput(course.totalPriceCents) : "",
  );
  const [count, setCount] = useState(String(course?.installments || 1));
  const [firstDueDate, setFirstDueDate] = useState(today);
  const { plan, text } = describePlan(value, count, firstDueDate);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!free && !plan) return;
    run(
      () => confirmSignup(signup.id, free ? null : plan),
      free
        ? "Inscrição confirmada."
        : "Inscrição confirmada e cobranças criadas.",
      onClose,
    );
  };
  return (
    <Dialog
      title="Confirmar inscrição"
      description={`${signup.fullName}, ${signup.courseTitle}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-stone-700">
          <input
            type="checkbox"
            checked={free}
            onChange={(event) => setFree(event.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          Confirmar sem cobrança (bolsa ou cortesia)
        </label>
        {!free && (
          <>
            <Field
              label="Valor combinado (R$)"
              inputMode="decimal"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              required
            />
            <Field
              label="Número de parcelas"
              type="number"
              min={1}
              max={60}
              value={count}
              onChange={(event) => setCount(event.target.value)}
              required
            />
            <Field
              label="Primeiro vencimento"
              type="date"
              value={firstDueDate}
              onChange={(event) => setFirstDueDate(event.target.value)}
              required
            />
            <PaymentPreview text={text} />
          </>
        )}
        <Button type="submit" isLoading={pending} disabled={!free && !plan}>
          Confirmar inscrição
        </Button>
      </form>
    </Dialog>
  );
}

function NotesDialog({
  signup,
  onClose,
}: {
  signup: Signup;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [notes, setNotes] = useState(signup.adminNotes ?? "");
  return (
    <Dialog
      title="Anotação"
      description={`Só a administração vê. ${signup.fullName}`}
      onClose={onClose}
    >
      <TextAreaField
        label="Anotação"
        maxLength={4000}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      <Button
        isLoading={pending}
        onClick={() =>
          run(
            () => saveSignupNotes(signup.id, notes),
            "Anotação salva.",
            onClose,
          )
        }
      >
        Salvar
      </Button>
    </Dialog>
  );
}

function AddDialog({
  courses,
  onClose,
}: {
  courses: CourseOption[];
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [form, setForm] = useState({
    courseId: "",
    fullName: "",
    phone: "",
    email: "",
  });
  const set =
    (key: keyof typeof form) => (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));
  return (
    <Dialog
      title="Adicionar inscrição"
      description="Para quem se inscreveu por WhatsApp, telefone ou pessoalmente."
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => addManualSignup(form), "Inscrição adicionada.", onClose);
        }}
      >
        <SelectField
          label="Curso"
          value={form.courseId}
          onChange={set("courseId")}
          required
        >
          <option value="">Escolha o curso</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </SelectField>
        <Field
          label="Nome completo"
          value={form.fullName}
          onChange={set("fullName")}
          required
        />
        <Field
          label="WhatsApp com DDD"
          type="tel"
          value={form.phone}
          onChange={set("phone")}
          required
        />
        <Field
          label="E-mail (opcional)"
          type="email"
          value={form.email}
          onChange={set("email")}
        />
        <Button type="submit" isLoading={pending}>
          Adicionar
        </Button>
      </form>
    </Dialog>
  );
}
