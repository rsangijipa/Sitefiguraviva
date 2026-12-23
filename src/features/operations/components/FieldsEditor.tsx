"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { saveSignupFields } from "@/app/actions/admin/operations";
import {
  FIELD_TYPES,
  hasOptions,
  signupFieldsSchema,
  type FieldType,
  type SignupField,
} from "../domain/signup-fields";
import { Field, SelectField, TextAreaField, useOperation } from "./shared";

const blank = (): SignupField => ({
  id: crypto.randomUUID(),
  type: "text",
  label: "",
  help: "",
  required: true,
  options: [],
  allowOther: false,
});

/** Perguntas extras do formulário de inscrição de um curso. */
export function FieldsEditor({
  courseId,
  items,
  onChange: setItems,
}: {
  courseId: string;
  items: SignupField[];
  /** O estado fica na tela do curso: trocar de aba não perde o que foi digitado. */
  onChange: Dispatch<SetStateAction<SignupField[]>>;
}) {
  const [problem, setProblem] = useState("");
  const { pending, run } = useOperation();

  const change = (id: string, patch: Partial<SignupField>) =>
    setItems((list) =>
      list.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  const move = (index: number, step: -1 | 1) =>
    setItems((list) => {
      const next = [...list];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  const save = () => {
    const cleaned = items.map((item) => ({
      ...item,
      options: hasOptions(item.type)
        ? item.options.map((option) => option.trim()).filter(Boolean)
        : [],
    }));
    const parsed = signupFieldsSchema.safeParse(cleaned);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setProblem(
        typeof issue.path[0] === "number"
          ? `Pergunta ${issue.path[0] + 1}: ${issue.message}`
          : issue.message,
      );
      return;
    }
    setProblem("");
    run(() => saveSignupFields(courseId, parsed.data), "Perguntas salvas.");
  };

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      <p className="text-sm text-stone-700">
        Nome, WhatsApp, e-mail e autorização de uso dos dados já são sempre
        pedidos. Acrescente aqui o que só este curso precisa perguntar.
      </p>
      {items.map((item, index) => (
        <fieldset
          key={item.id}
          className="space-y-3 rounded-xl border border-stone-200 p-3"
        >
          <legend className="px-1 text-xs font-bold uppercase tracking-wider text-stone-600">
            Pergunta {index + 1}
          </legend>
          <Field
            label="Pergunta"
            value={item.label}
            maxLength={300}
            onChange={(event) => change(item.id, { label: event.target.value })}
          />
          <TextAreaField
            label="Explicação (opcional)"
            value={item.help}
            maxLength={2000}
            onChange={(event) => change(item.id, { help: event.target.value })}
          />
          <SelectField
            label="Tipo de resposta"
            value={item.type}
            onChange={(event) => {
              const type = event.target.value as FieldType;
              change(item.id, {
                type,
                options:
                  hasOptions(type) && !item.options.length
                    ? [""]
                    : item.options,
              });
            }}
          >
            {Object.entries(FIELD_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          {hasOptions(item.type) && (
            <div className="space-y-2">
              {item.options.map((option, position) => (
                <div key={position} className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Field
                      label={`Opção ${position + 1}`}
                      value={option}
                      maxLength={300}
                      onChange={(event) =>
                        change(item.id, {
                          options: item.options.map((value, i) =>
                            i === position ? event.target.value : value,
                          ),
                        })
                      }
                    />
                  </div>
                  <Button
                    variant="ghost"
                    aria-label={`Remover opção ${position + 1}`}
                    onClick={() =>
                      change(item.id, {
                        options: item.options.filter((_, i) => i !== position),
                      })
                    }
                  >
                    <X size={16} />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                leftIcon={<Plus size={16} />}
                onClick={() =>
                  change(item.id, { options: [...item.options, ""] })
                }
              >
                Adicionar opção
              </Button>
              <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-primary"
                  checked={item.allowOther}
                  onChange={(event) =>
                    change(item.id, { allowOther: event.target.checked })
                  }
                />
                Permitir &ldquo;Outro&rdquo; com texto
              </label>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex min-h-11 items-center gap-3 text-sm text-stone-700">
              <input
                type="checkbox"
                className="h-5 w-5 accent-primary"
                checked={item.required}
                onChange={(event) =>
                  change(item.id, { required: event.target.checked })
                }
              />
              Obrigatória
            </label>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                aria-label="Subir pergunta"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp size={16} />
              </Button>
              <Button
                variant="ghost"
                aria-label="Descer pergunta"
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown size={16} />
              </Button>
              <Button
                variant="ghost"
                aria-label={`Remover pergunta ${index + 1}`}
                onClick={() =>
                  setItems((list) => list.filter((f) => f.id !== item.id))
                }
              >
                <Trash2 size={16} />
              </Button>
            </div>
          </div>
        </fieldset>
      ))}
      <Button
        variant="outline"
        leftIcon={<Plus size={16} />}
        onClick={() => setItems((list) => [...list, blank()])}
      >
        Adicionar pergunta
      </Button>
      {problem && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {problem}
        </p>
      )}
      <Button isLoading={pending} onClick={save}>
        Salvar perguntas
      </Button>
    </section>
  );
}
