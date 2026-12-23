import { Pencil, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { getImageSrc } from "@/lib/imageUtils";
import type { Mediator } from "@/utils/mediators";

/** Mediadores cadastrados, em cartões compactos com foto. */
export function MediatorList({
  items,
  disabled,
  onEdit,
  onRemove,
}: {
  items: Mediator[];
  disabled: boolean;
  onEdit: (member: Mediator) => void;
  onRemove: (member: Mediator) => void;
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((member) => (
        <li
          key={member.id}
          className="flex items-center gap-3 rounded-lg border border-stone-200 p-2"
        >
          <Avatar className="h-12 w-12 shrink-0 border border-stone-200">
            <AvatarImage
              src={getImageSrc(member.image, "")}
              alt={`Foto de ${member.name}`}
              className="object-cover"
            />
            <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
              {member.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-stone-800">
              {member.name}
            </p>
            <p className="truncate text-xs text-stone-600">{member.role}</p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onEdit(member)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-primary hover:bg-stone-100 disabled:opacity-50"
            aria-label={`Editar ${member.name}`}
            title="Editar"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(member)}
            className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-50"
            aria-label={`Excluir ${member.name}`}
            title="Excluir"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
