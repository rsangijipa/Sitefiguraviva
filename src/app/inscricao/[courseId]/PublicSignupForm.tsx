"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { usePublicContact } from "@/features/public-site/components/PublicContactProvider";
import { whatsAppUrl } from "@/lib/whatsapp";
import {
  submitPublicSignup,
  type PublicSignupField,
} from "@/app/actions/public-signup";
import type { SignupField } from "@/features/operations/domain/signup-fields";
import SignupQuestion from "./SignupQuestion";

export default function PublicSignupForm({
  courseId,
  courseTitle,
  questions = [],
}: {
  courseId: string;
  courseTitle: string;
  questions?: SignupField[];
}) {
  const [questionErrors, setQuestionErrors] = useState<Record<string, string>>(
    {},
  );
  const contact = usePublicContact();
  const form = useRef<HTMLFormElement>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<
    Partial<Record<PublicSignupField, string>>
  >({});
  const whatsapp = whatsAppUrl(
    contact.whatsappNumber,
    `Olá! ${sent ? "Acabei de me inscrever" : "Quero me inscrever"} em "${courseTitle}".`,
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "");
    setSending(true);
    setError("");
    setFields({});
    setQuestionErrors({});
    try {
      const result = await submitPublicSignup({
        courseId,
        fullName: text("fullName"),
        phone: text("phone"),
        email: text("email").trim(),
        profession: text("profession"),
        city: text("city"),
        message: text("message"),
        consent: (data.get("consent") === "on") as true,
        website: text("website"),
        answers: Object.fromEntries(
          questions.map((question) => [
            question.id,
            data
              .getAll(`q-${question.id}`)
              .map(String)
              // "Outro" é substituído pelo texto digitado ao lado.
              .map((value) =>
                value === "__outro__" ? text(`q-${question.id}-outro`) : value,
              ),
          ]),
        ),
      });
      if (result.success) {
        setSent(true);
        return;
      }
      setError(result.error ?? "Não foi possível enviar.");
      setFields(result.fields ?? {});
      setQuestionErrors(result.questions ?? {});
      const missed = Object.keys(result.questions ?? {})[0];
      if (missed)
        form.current
          ?.querySelector<HTMLElement>(`[name="q-${missed}"]`)
          ?.focus();
      const first = Object.keys(result.fields ?? {})[0];
      if (first)
        form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    } catch {
      setError(
        "Não foi possível enviar. Confira sua conexão e tente novamente.",
      );
    } finally {
      setSending(false);
    }
  };

  const card =
    "rounded-[24px] border border-border/80 bg-paper/95 p-6 shadow-[0_16px_50px_-24px_rgba(38,58,58,0.25)] sm:p-8";

  if (sent)
    return (
      <section className={card} role="status">
        <CheckCircle2 size={40} className="text-primary" aria-hidden="true" />
        <h2 className="mt-4 font-serif text-2xl font-semibold text-primary">
          Inscrição recebida
        </h2>
        <p className="mt-3 text-base leading-relaxed text-text/80">
          O instituto vai falar com você pelo WhatsApp para confirmar a vaga e
          combinar o pagamento. Nenhum valor foi cobrado.
        </p>
        <div className="mt-6 grid gap-3">
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-bold text-white hover:bg-primary-dark"
            >
              <MessageCircle size={18} aria-hidden="true" /> Falar agora no
              WhatsApp
            </a>
          )}
          <Link
            href="/formacoes"
            className="inline-flex min-h-12 items-center justify-center rounded-md border border-border px-6 text-sm font-bold text-primary hover:bg-areia"
          >
            Ver outras formações
          </Link>
        </div>
      </section>
    );

  return (
    <section className={card} aria-labelledby="signup-title">
      <h2
        id="signup-title"
        className="font-serif text-2xl font-semibold text-primary"
      >
        Faça sua inscrição
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-text/80">
        Leva cerca de um minuto. Não é preciso criar conta nem pagar agora.
      </p>
      <form ref={form} onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Input
          name="fullName"
          label="Nome completo"
          autoComplete="name"
          maxLength={200}
          required
          error={fields.fullName}
        />
        <Input
          name="phone"
          label="WhatsApp com DDD"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(69) 99999-8888"
          maxLength={40}
          required
          error={fields.phone}
        />
        <Input
          name="email"
          label="E-mail (opcional)"
          type="email"
          autoComplete="email"
          maxLength={254}
          error={fields.email}
        />
        {questions.map((question) => (
          <SignupQuestion
            key={question.id}
            field={question}
            error={questionErrors[question.id]}
          />
        ))}
        {/* Curso com perguntas próprias dispensa os campos genéricos. */}
        {!questions.length && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                name="profession"
                label="Profissão (opcional)"
                autoComplete="organization-title"
                maxLength={200}
                error={fields.profession}
              />
              <Input
                name="city"
                label="Cidade (opcional)"
                autoComplete="address-level2"
                maxLength={200}
                error={fields.city}
              />
            </div>
            <label className="block text-sm font-bold text-text">
              Alguma dúvida ou observação? (opcional)
              <textarea
                name="message"
                rows={3}
                maxLength={2000}
                className="mt-1 block w-full rounded-md border border-border bg-paper p-3 text-base font-normal text-text focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/15"
              />
            </label>
          </>
        )}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label>
            Não preencha
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <label className="flex items-start gap-3 rounded-md border border-border p-3 text-sm leading-relaxed text-text">
          <input
            type="checkbox"
            name="consent"
            aria-invalid={fields.consent ? true : undefined}
            aria-describedby={fields.consent ? "consent-error" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-primary"
          />
          <span>
            Autorizo o Instituto Figura Viva a usar estes dados para tratar da
            minha inscrição e entrar em contato comigo, conforme a{" "}
            <Link
              href="/privacidade"
              target="_blank"
              className="font-bold text-primary underline"
            >
              Política de Privacidade
            </Link>
            .
          </span>
        </label>
        {fields.consent && (
          <p id="consent-error" className="text-sm text-terra">
            {fields.consent}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-md border border-terra/40 bg-terra/5 p-3 text-sm font-medium text-terra"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={sending}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-primary text-base font-bold text-white transition-colors hover:bg-primary-dark disabled:opacity-60"
        >
          {sending && (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          )}
          {sending ? "Enviando…" : "Enviar inscrição"}
        </button>
        {whatsapp && (
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-primary underline"
          >
            <MessageCircle size={16} aria-hidden="true" /> Prefiro falar pelo
            WhatsApp
          </a>
        )}
      </form>
    </section>
  );
}
