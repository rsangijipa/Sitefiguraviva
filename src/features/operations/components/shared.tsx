"use client";

import { useId, useState, useTransition, type ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";
import { formatPhone, whatsAppUrl } from "@/lib/whatsapp";
import {
  registerMessageOpened,
  type OperationResult,
} from "@/app/actions/admin/operations";
import { renderTemplate, type TemplateValues } from "../domain/messages";
import type { MessageTemplate } from "../domain/types";

/** Executa uma ação do servidor com aviso de resultado e trava de clique duplo. */
export function useOperation() {
  const { addToast } = useToast();
  const [pending, start] = useTransition();
  const run = (
    work: () => Promise<OperationResult>,
    message: string,
    onSuccess?: () => void,
  ) => {
    if (pending) return;
    start(async () => {
      try {
        const result = await work();
        if (!result.success) {
          addToast(result.error ?? "Não foi possível salvar.", "error");
          return;
        }
        if (message) addToast(message, "success");
        onSuccess?.();
      } catch {
        addToast(
          "Não foi possível salvar. Confira sua conexão e tente novamente.",
          "error",
        );
      }
    });
  };
  return { pending, run };
}

const control =
  "mt-1 block w-full min-h-11 rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export function Field({
  label,
  hint,
  ...props
}: {
  label: string;
  hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-stone-700">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={control}
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-stone-600">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SelectField({
  label,
  children,
  ...props
}: { label: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-stone-700">
        {label}
      </label>
      <select id={id} className={control} {...props}>
        {children}
      </select>
    </div>
  );
}

export function TextAreaField({
  label,
  ...props
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-stone-700">
        {label}
      </label>
      <textarea id={id} rows={4} className={control} {...props} />
    </div>
  );
}

export function Dialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal isOpen onClose={onClose} ariaLabel={title}>
      <ModalContent size="sm">
        <ModalHeader>
          <h2 className="font-serif text-xl font-semibold text-primary">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm text-stone-600">{description}</p>
          )}
        </ModalHeader>
        <ModalBody>
          <div className="space-y-4">{children}</div>
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

export function Pill({
  tone,
  children,
}: {
  tone: "green" | "amber" | "red" | "blue" | "gray";
  children: ReactNode;
}) {
  const tones = {
    green: "bg-green-100 text-green-900",
    amber: "bg-amber-100 text-amber-900",
    red: "bg-red-100 text-red-900",
    blue: "bg-blue-100 text-blue-900",
    gray: "bg-stone-200 text-stone-800",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function FilterTabs<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors",
            value === option.value
              ? "border-primary bg-primary text-white"
              : "border-stone-300 bg-white text-stone-700 hover:border-primary",
          )}
        >
          {option.label}
          {option.count !== undefined && ` (${option.count})`}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-600">
      {children}
    </p>
  );
}

/** Link que abre o WhatsApp com o texto pronto. Quem envia é a pessoa. */
export function WhatsAppLink({
  phone,
  text,
  referenceKey,
  signupId,
  chargeId,
  onOpened,
}: {
  phone: string | null;
  text: string;
  referenceKey: string;
  signupId: string | null;
  chargeId: string | null;
  onOpened?: () => void;
}) {
  const { run } = useOperation();
  const href = whatsAppUrl(phone, text);
  if (!href)
    return (
      <p className="text-sm font-semibold text-red-800">
        Sem telefone válido para WhatsApp.
      </p>
    );
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        run(
          () => registerMessageOpened({ referenceKey, signupId, chargeId }),
          "",
        );
        onOpened?.();
      }}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-white hover:bg-primary-dark"
    >
      <MessageCircle size={17} aria-hidden="true" /> Abrir no WhatsApp
    </a>
  );
}

export function MessageDialog({
  name,
  phone,
  templates,
  values,
  signupId,
  chargeId,
  targetId,
  onClose,
}: {
  name: string;
  phone: string | null;
  templates: MessageTemplate[];
  values: TemplateValues;
  signupId: string | null;
  chargeId: string | null;
  targetId: string;
  onClose: () => void;
}) {
  const [templateId, setTemplateId] = useState(templates[0]?.id ?? "");
  const template = templates.find((item) => item.id === templateId);
  const [text, setText] = useState(
    templates[0] ? renderTemplate(templates[0].body, values) : "",
  );
  return (
    <Dialog
      title={`Mensagem para ${name}`}
      description={formatPhone(phone) || undefined}
      onClose={onClose}
    >
      {templates.length > 1 && (
        <SelectField
          label="Modelo"
          value={templateId}
          onChange={(event) => {
            const next = templates.find(
              (item) => item.id === event.target.value,
            );
            setTemplateId(event.target.value);
            setText(next ? renderTemplate(next.body, values) : "");
          }}
        >
          {templates.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </SelectField>
      )}
      <TextAreaField
        label="Texto"
        rows={8}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <WhatsAppLink
        phone={phone}
        text={text}
        signupId={signupId}
        chargeId={chargeId}
        referenceKey={
          template && template.kind !== "livre"
            ? `${template.kind}:${targetId}`
            : `livre:${targetId}`
        }
        onOpened={onClose}
      />
    </Dialog>
  );
}

/** Valor, parcelas e primeiro vencimento, com a prévia do que será criado. */
export function PaymentPreview({ text }: { text: string }) {
  return (
    <p
      aria-live="polite"
      className="rounded-lg bg-stone-100 p-3 text-sm text-stone-700"
    >
      {text}
    </p>
  );
}
