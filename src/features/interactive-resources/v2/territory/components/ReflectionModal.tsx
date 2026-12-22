import { useState } from 'react';
import { FolderOpen, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { useTerritoryStore } from '../state/useTerritoryStore';

export function ReflectionModal() {
  const open = useTerritoryStore((s) => s.reflectionOpen);
  const setOpen = useTerritoryStore((s) => s.setReflectionOpen);
  const reflection = useTerritoryStore((s) => s.scene.reflection);
  const setReflection = useTerritoryStore((s) => s.setReflection);
  const savedCompositions = useTerritoryStore((s) => s.savedCompositions);
  const saveComposition = useTerritoryStore((s) => s.saveComposition);
  const loadComposition = useTerritoryStore((s) => s.loadComposition);
  const deleteComposition = useTerritoryStore((s) => s.deleteComposition);
  const restorePresetTable = useTerritoryStore((s) => s.restorePresetTable);
  const highContrast = useTerritoryStore((s) => s.highContrast);

  const [newName, setNewName] = useState('');

  if (!open) return null;

  const panelCls = highContrast
    ? 'bg-[#0e0c0a] border-[#f4ede0]/70 text-white'
    : 'bg-[#211b15] border-[#b89b78]/30 text-[#f4ede8]';

  const itemCls = highContrast
    ? 'bg-[#1a1612] border-[#f4ede0]/40'
    : 'bg-[#2b231b] border-[#b89b78]/20';

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-end bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reflection-dialog-title"
    >
      <div
        className={`flex h-full max-h-[680px] w-full max-w-md flex-col rounded-2xl border p-6 shadow-2xl ${panelCls}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#b89b78]/20 pb-4">
          <div>
            <h2
              id="reflection-dialog-title"
              className="font-display text-lg font-medium tracking-tight"
            >
              Caderno do Território
            </h2>
            <p className="mt-0.5 text-xs text-[#c7b6a0]">
              Registro pessoal aberto, sem interpretações automáticas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Fechar painel de reflexão"
            className="rounded-lg border border-[#b89b78]/25 p-1.5 text-[#d8cab8] hover:bg-[#332920] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex-1 space-y-6 overflow-y-auto territory-scroll pr-1">
          {/* Optional Reflection Field */}
          <div>
            <label
              htmlFor="territory-reflection-field"
              className="block text-sm font-medium text-[#f0e5d5]"
            >
              O que este território mostra para você hoje?
            </label>
            <textarea
              id="territory-reflection-field"
              rows={5}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="Escreva livremente sobre proximidades, distâncias, limites ou apoios que observa..."
              className="mt-2 w-full rounded-xl border border-[#b89b78]/30 bg-[#16120d] p-3 text-sm leading-relaxed text-[#f4ede2] placeholder:text-[#8c7b68] focus:border-[#d9b88f] focus:outline-none"
            />
          </div>

          {/* Save Current Composition */}
          <div className="border-t border-[#b89b78]/20 pt-4">
            <h3 className="text-sm font-medium text-[#f0e5d5]">Salvar composição atual</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveComposition(newName);
                setNewName('');
              }}
              className="mt-2 flex gap-2"
            >
              <label htmlFor="modal-comp-name" className="sr-only">
                Nome da composição
              </label>
              <input
                id="modal-comp-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ex.: Rede de apoio atual"
                maxLength={40}
                className="flex-1 rounded-xl border border-[#b89b78]/30 bg-[#16120d] px-3 py-2 text-xs text-white placeholder:text-[#8c7b68] focus:border-[#d9b88f] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d9b88f] px-3.5 py-2 text-xs font-semibold text-[#231b13] hover:bg-[#e5c7a1] cursor-pointer whitespace-nowrap"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salvar</span>
              </button>
            </form>
          </div>

          {/* Saved Compositions List */}
          <div className="border-t border-[#b89b78]/20 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#f0e5d5]">
                Composições salvas ({savedCompositions.length})
              </h3>
              <button
                type="button"
                onClick={() => {
                  restorePresetTable();
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs text-[#d9b88f] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Restaurar exemplo</span>
              </button>
            </div>

            {savedCompositions.length === 0 ? (
              <p className="mt-3 text-xs text-[#a7957e]">
                Nenhuma composição salva ainda.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {savedCompositions.map((comp) => (
                  <li
                    key={comp.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${itemCls}`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-[#f4ede2]">
                        {comp.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#a89782]">
                        {comp.data.objects.length} peças ·{' '}
                        {new Date(comp.savedAt).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          loadComposition(comp.id);
                          setOpen(false);
                        }}
                        aria-label={`Carregar composição ${comp.name}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#b89b78]/30 bg-[#352b22] px-2.5 py-1.5 text-xs font-medium text-[#f4ede2] hover:bg-[#44372c] cursor-pointer"
                      >
                        <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Abrir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteComposition(comp.id)}
                        aria-label={`Excluir composição ${comp.name}`}
                        className="rounded-lg border border-red-400/30 bg-red-950/40 p-1.5 text-red-200 hover:bg-red-900/60 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
