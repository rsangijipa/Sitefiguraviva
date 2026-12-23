"use client";

import { Plus, Trash2 } from "lucide-react";
import type { Partner } from "@/lib/page-content";

const input =
  "mt-1 w-full rounded-lg border border-stone-200 bg-white p-3 font-normal";

export default function PartnersSettings({
  items,
  onChange,
}: {
  items: Partner[];
  onChange: (items: Partner[]) => void;
}) {
  const update = (id: string, patch: Partial<Partner>) =>
    onChange(
      items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  return (
    <div className="space-y-4">
      {items.map((partner, index) => (
        <fieldset
          key={partner.id}
          className="space-y-3 rounded-xl border border-stone-200 p-4"
        >
          <legend className="px-2 text-sm font-bold text-primary">
            Parceiro {index + 1}
          </legend>
          <label className="block text-sm font-semibold text-primary">
            Tipo
            <select
              value={partner.kind}
              onChange={(e) =>
                update(partner.id, { kind: e.target.value as Partner["kind"] })
              }
              className={input}
            >
              <option value="comercial">Comercial</option>
              <option value="pessoa">Pessoa</option>
            </select>
          </label>
          <label className="block text-sm font-semibold text-primary">
            Nome
            <input
              value={partner.name}
              onChange={(e) => update(partner.id, { name: e.target.value })}
              className={input}
            />
          </label>
          <label className="block text-sm font-semibold text-primary">
            Descrição
            <textarea
              rows={3}
              value={partner.description}
              onChange={(e) =>
                update(partner.id, { description: e.target.value })
              }
              className={input}
            />
          </label>
          <label className="block text-sm font-semibold text-primary">
            Site ou rede social
            <input
              type="url"
              placeholder="https://"
              value={partner.link}
              onChange={(e) => update(partner.id, { link: e.target.value })}
              className={input}
            />
          </label>
          <button
            type="button"
            onClick={() =>
              onChange(items.filter((item) => item.id !== partner.id))
            }
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-red-800"
          >
            <Trash2 size={16} aria-hidden="true" /> Remover parceiro {index + 1}
          </button>
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() =>
          onChange([
            ...items,
            {
              id: crypto.randomUUID(),
              name: "",
              description: "",
              link: "",
              kind: "comercial",
            },
          ])
        }
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-primary px-4 text-sm font-semibold text-primary"
      >
        <Plus size={16} aria-hidden="true" /> Adicionar parceiro
      </button>
    </div>
  );
}
