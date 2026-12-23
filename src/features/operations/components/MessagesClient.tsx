"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { Button } from "@/components/ui/Button";
import { formatPhone } from "@/lib/whatsapp";
import { deleteTemplate, saveTemplate } from "@/app/actions/admin/operations";
import {
  FIELDS_BY_KIND,
  renderTemplate,
  templateFor,
  unknownFields,
  type Contact,
  type TemplateValues,
} from "../domain/messages";
import {
  TEMPLATE_KIND_LABEL,
  type MessageTemplate,
  type TemplateKind,
} from "../domain/types";
import {
  Dialog,
  Empty,
  Field,
  FilterTabs,
  MessageDialog,
  Pill,
  TextAreaField,
  useOperation,
  WhatsAppLink,
} from "./shared";

const TONE = {
  boas_vindas: "blue",
  vencimento: "amber",
  atraso: "red",
  lembrete: "green",
} as const;

const SAMPLE: TemplateValues = {
  nome: "Ana",
  curso: "Formação em Gestalt-terapia",
  valor: "R$ 300,00",
  parcela: "2 de 5",
  vencimento: "10/03/2027",
  data_encontro: "12/03/2027",
  horario: "19:00",
};

type Draft = { id?: string; kind: TemplateKind; title: string; body: string };

export function MessagesClient({
  contacts,
  templates,
}: {
  contacts: Contact[];
  templates: MessageTemplate[];
}) {
  const [tab, setTab] = useState<"hoje" | "modelos">("hoje");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [adjusting, setAdjusting] = useState<Contact | null>(null);

  return (
    <AdminPageShell
      title="WhatsApp"
      description="Quem precisa de uma mensagem hoje, com o texto pronto. O WhatsApp abre com a mensagem escrita e você toca em enviar."
      actions={
        tab === "modelos" && (
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => setEditing({ kind: "livre", title: "", body: "" })}
          >
            Novo modelo
          </Button>
        )
      }
    >
      <FilterTabs<"hoje" | "modelos">
        label="Seção"
        value={tab}
        onChange={setTab}
        options={[
          { value: "hoje", label: "Mensagens de hoje", count: contacts.length },
          { value: "modelos", label: "Modelos de mensagem" },
        ]}
      />
      {tab === "hoje" ? (
        contacts.length === 0 ? (
          <Empty>
            Nenhuma mensagem pendente. Novas inscrições, vencimentos nos
            próximos 3 dias, atrasos e encontros nos próximos 2 dias aparecem
            aqui sozinhos.
          </Empty>
        ) : (
          <>
            <p className="text-sm text-stone-600">
              Ao abrir o WhatsApp, a pessoa sai desta lista. Se não chegar a
              enviar, você ainda pode escrever para ela em Inscrições ou no
              Financeiro.
            </p>
            <ul className="space-y-3">
              {contacts.map((contact) => {
                const template = templateFor(templates, contact.kind);
                const text = template
                  ? renderTemplate(template.body, contact.values)
                  : "";
                return (
                  <li
                    key={contact.referenceKey}
                    className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-bold text-stone-800 break-words">
                          {contact.name}
                        </h2>
                        <p className="text-sm text-stone-600">
                          {[formatPhone(contact.phone), contact.reason]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <Pill tone={TONE[contact.kind]}>
                        {TEMPLATE_KIND_LABEL[contact.kind]}
                      </Pill>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
                      {text}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <WhatsAppLink
                        phone={contact.phone}
                        text={text}
                        referenceKey={contact.referenceKey}
                        signupId={contact.signupId}
                        chargeId={contact.chargeId}
                      />
                      {contact.phone && (
                        <Button
                          variant="ghost"
                          onClick={() => setAdjusting(contact)}
                        >
                          Ajustar texto
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {templates.map((template) => (
            <li
              key={template.id}
              className="flex flex-col rounded-2xl border border-stone-200 bg-white p-4 sm:p-5"
            >
              <h2 className="font-bold text-stone-800 break-words">
                {template.title}
              </h2>
              <p className="text-xs text-stone-600">
                {TEMPLATE_KIND_LABEL[template.kind]}
              </p>
              <p className="my-3 flex-1 whitespace-pre-wrap break-words text-sm text-stone-700">
                {template.body}
              </p>
              <Button
                variant="outline"
                className="self-start"
                leftIcon={<Pencil size={15} />}
                onClick={() => setEditing(template)}
              >
                Editar
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <TemplateDialog draft={editing} onClose={() => setEditing(null)} />
      )}
      {adjusting && (
        <MessageDialog
          name={adjusting.name}
          phone={adjusting.phone}
          templates={templates.filter((item) => item.kind === adjusting.kind)}
          values={adjusting.values}
          signupId={adjusting.signupId}
          chargeId={adjusting.chargeId}
          // Tudo após o tipo: no lembrete, inclui a data do encontro.
          targetId={adjusting.referenceKey.slice(adjusting.kind.length + 1)}
          onClose={() => setAdjusting(null)}
        />
      )}
    </AdminPageShell>
  );
}

function TemplateDialog({
  draft,
  onClose,
}: {
  draft: Draft;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body);
  const unknown = unknownFields(body, draft.kind);
  return (
    <Dialog
      title={draft.id ? "Editar modelo" : "Novo modelo"}
      description={TEMPLATE_KIND_LABEL[draft.kind]}
      onClose={onClose}
    >
      <Field
        label="Nome do modelo"
        maxLength={120}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <TextAreaField
        label="Mensagem"
        rows={8}
        maxLength={1500}
        value={body}
        onChange={(event) => setBody(event.target.value)}
      />
      <div>
        <p className="text-sm text-stone-700">
          Toque para inserir um campo, preenchido sozinho para cada pessoa:
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FIELDS_BY_KIND[draft.kind].map((field) => (
            <button
              key={field}
              type="button"
              onClick={() => setBody((current) => `${current}{${field}}`)}
              className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold text-primary"
            >
              {`{${field}}`}
            </button>
          ))}
        </div>
      </div>
      {unknown.length > 0 ? (
        <p role="alert" className="text-sm font-semibold text-red-800">
          Campo que este modelo não preenche:{" "}
          {unknown.map((name) => `{${name}}`).join(", ")}
        </p>
      ) : (
        body && (
          <div>
            <p className="text-sm font-semibold text-stone-700">Exemplo</p>
            <p className="mt-1 whitespace-pre-wrap break-words rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
              {renderTemplate(body, SAMPLE)}
            </p>
          </div>
        )
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          isLoading={pending}
          disabled={!title.trim() || !body.trim() || unknown.length > 0}
          onClick={() =>
            run(
              () =>
                saveTemplate({ id: draft.id, kind: draft.kind, title, body }),
              "Modelo salvo.",
              onClose,
            )
          }
        >
          Salvar
        </Button>
        {draft.id && draft.kind === "livre" && (
          <Button
            variant="ghost"
            isLoading={pending}
            onClick={() =>
              run(() => deleteTemplate(draft.id!), "Modelo excluído.", onClose)
            }
          >
            Excluir modelo
          </Button>
        )}
      </div>
    </Dialog>
  );
}
