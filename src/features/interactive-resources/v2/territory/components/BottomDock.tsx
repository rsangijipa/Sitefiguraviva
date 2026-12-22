import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CircleDot,
  Download,
  Eraser,
  FolderHeart,
  Layers,
  Magnet,
  MapPin,
  PenLine,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { soundscape } from '../audio/soundscape';
import {
  BOUNDARY_STYLE_LABELS,
  LABEL_SUGGESTIONS,
  OBJECT_CATALOG,
  PATH_STYLE_LABELS,
  THEME_PRESETS,
  WOOD_TONE_HEX,
  WOOD_TONE_LABELS,
} from '../state/territoryLogic';
import { useTerritoryStore } from '../state/useTerritoryStore';
import type {
  BoundaryStyle,
  PathStyle,
  ThemePreset,
  ToolTab,
  WoodTone,
} from '../types/territory';

const TABS: Array<{ id: ToolTab; label: string; icon: typeof Users }> = [
  { id: 'personagens', label: 'Personagens', icon: Users },
  { id: 'lugares', label: 'Lugares', icon: MapPin },
  { id: 'limites', label: 'Limites', icon: CircleDot },
  { id: 'caminhos', label: 'Caminhos', icon: PenLine },
  { id: 'etiquetas', label: 'Etiquetas', icon: Tag },
  { id: 'composicoes', label: 'Composições', icon: FolderHeart },
];

export function BottomDock() {
  const activeTab = useTerritoryStore((s) => s.activeTab);
  const setActiveTab = useTerritoryStore((s) => s.setActiveTab);
  const dockCollapsed = useTerritoryStore((s) => s.dockCollapsed);
  const setDockCollapsed = useTerritoryStore((s) => s.setDockCollapsed);
  const highContrast = useTerritoryStore((s) => s.highContrast);

  const selection = useTerritoryStore((s) => s.selection);
  const groupSelectionIds = useTerritoryStore((s) => s.groupSelectionIds);
  const scene = useTerritoryStore((s) => s.scene);

  const addObject = useTerritoryStore((s) => s.addObject);
  const updateObjectProps = useTerritoryStore((s) => s.updateObjectProps);
  const removeObject = useTerritoryStore((s) => s.removeObject);
  const addBoundary = useTerritoryStore((s) => s.addBoundary);
  const updateBoundary = useTerritoryStore((s) => s.updateBoundary);
  const removeBoundary = useTerritoryStore((s) => s.removeBoundary);

  const pathDrawMode = useTerritoryStore((s) => s.pathDrawMode);
  const setPathDrawMode = useTerritoryStore((s) => s.setPathDrawMode);
  const connectSelectedObjects = useTerritoryStore((s) => s.connectSelectedObjects);
  const removePath = useTerritoryStore((s) => s.removePath);

  const showLabels = useTerritoryStore((s) => s.showLabels);
  const setShowLabels = useTerritoryStore((s) => s.setShowLabels);
  const placingLabelMode = useTerritoryStore((s) => s.placingLabelMode);
  const setPlacingLabelMode = useTerritoryStore((s) => s.setPlacingLabelMode);
  const addStandaloneLabel = useTerritoryStore((s) => s.addStandaloneLabel);
  const updateStandaloneLabel = useTerritoryStore((s) => s.updateStandaloneLabel);
  const removeStandaloneLabel = useTerritoryStore((s) => s.removeStandaloneLabel);

  const snapEnabled = useTerritoryStore((s) => s.snapEnabled);
  const setSnapEnabled = useTerritoryStore((s) => s.setSnapEnabled);
  const setTheme = useTerritoryStore((s) => s.setTheme);
  const clearTable = useTerritoryStore((s) => s.clearTable);
  const restorePresetTable = useTerritoryStore((s) => s.restorePresetTable);
  const saveComposition = useTerritoryStore((s) => s.saveComposition);
  const triggerExportImage = useTerritoryStore((s) => s.triggerExportImage);
  const setReflectionOpen = useTerritoryStore((s) => s.setReflectionOpen);

  const [customLabelInput, setCustomLabelInput] = useState('');
  const [saveNameInput, setSaveNameInput] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const selectedObject =
    selection?.type === 'object'
      ? scene.objects.find((o) => o.id === selection.id) ?? null
      : null;
  const selectedBoundary =
    selection?.type === 'boundary'
      ? scene.boundaries.find((b) => b.id === selection.id) ?? null
      : null;
  const selectedPath =
    selection?.type === 'path'
      ? scene.paths.find((p) => p.id === selection.id) ?? null
      : null;
  const selectedStandaloneLabel =
    selection?.type === 'label'
      ? scene.standaloneLabels.find((l) => l.id === selection.id) ?? null
      : null;

  const dockBg = highContrast
    ? 'bg-[#0e0c0a] border-[#f4ede0]/65 text-white'
    : 'bg-[#1d1712]/55 backdrop-blur-xl backdrop-saturate-150 border-[#f4e6d4]/15 text-[#f4ede8]';

  const cardBtn = highContrast
    ? 'border-[#f4ede0]/45 bg-[#1b1713] text-white hover:bg-[#2f2822]'
    : 'border-[#b89b78]/20 bg-[#2b231b] text-[#efe6da] hover:bg-[#382d23] hover:border-[#d4b68c]/45';

  const applyLabelToSelection = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (selectedObject) {
      updateObjectProps(selectedObject.id, { label: clean }, true);
    } else if (selectedBoundary) {
      updateBoundary(selectedBoundary.id, { label: clean }, true);
    } else if (selectedStandaloneLabel) {
      updateStandaloneLabel(selectedStandaloneLabel.id, { text: clean });
    } else {
      addStandaloneLabel(clean, 0, 0);
    }
    soundscape.playWoodTap(1.1);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveComposition(saveNameInput);
    setSaveNameInput('');
  };

  return (
    <div className="imv-hide-collapsed pointer-events-none absolute bottom-2.5 left-0 right-0 z-20 flex flex-col items-center px-2.5">
      {/* Dock principal (recolhido junto com a Barra Imersiva — tecla H) */}
      <motion.section
        aria-label="Ferramentas do território"
        initial={false}
        animate={{
          y: dockCollapsed ? 220 : 0,
          opacity: dockCollapsed ? 0 : 1,
        }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full max-w-[920px] rounded-2xl border shadow-xl ${dockBg} ${
          dockCollapsed ? 'pointer-events-none h-0 overflow-hidden border-0' : 'pointer-events-auto'
        }`}
      >
        {/* Top Row: Category Tabs + Contextual Selection Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b89b78]/15 px-3 py-2">
          <div role="tablist" aria-label="Categorias de ferramentas" className="flex items-center gap-1 overflow-x-auto territory-scroll">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    active
                      ? highContrast
                        ? 'bg-amber-300 text-[#0e0c0a]'
                        : 'bg-[#d9b88f] text-[#231b13]'
                      : 'text-[#d8cab8] hover:bg-[#332920] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Contextual Actions for Current Selection */}
          {selectedObject && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="max-w-[120px] truncate font-medium text-[#e9d9c3]">
                {selectedObject.label || selectedObject.name}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateObjectProps(
                    selectedObject.id,
                    { rotationY: selectedObject.rotationY - Math.PI / 4 },
                    true,
                  )
                }
                aria-label="Girar peça à esquerda (Q)"
                title="Girar esquerda (Q)"
                className={`rounded-md border p-1.5 cursor-pointer ${cardBtn}`}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateObjectProps(
                    selectedObject.id,
                    { rotationY: selectedObject.rotationY + Math.PI / 4 },
                    true,
                  )
                }
                aria-label="Girar peça à direita (E)"
                title="Girar direita (E)"
                className={`rounded-md border p-1.5 cursor-pointer ${cardBtn}`}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {/* Wood Tone Swatches */}
              <div className="hidden sm:flex items-center gap-1 px-1" role="group" aria-label="Tom de madeira">
                {(Object.keys(WOOD_TONE_HEX) as WoodTone[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => updateObjectProps(selectedObject.id, { tone }, true)}
                    aria-label={`Tom ${WOOD_TONE_LABELS[tone]}`}
                    title={WOOD_TONE_LABELS[tone]}
                    style={{ backgroundColor: `#${WOOD_TONE_HEX[tone].toString(16).padStart(6, '0')}` }}
                    className={`h-4 w-4 rounded-full border cursor-pointer ${
                      selectedObject.tone === tone
                        ? 'border-white ring-2 ring-amber-300/70'
                        : 'border-black/40 opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => removeObject(selectedObject.id)}
                aria-label={`Remover ${selectedObject.label || selectedObject.name}`}
                title="Remover peça (Delete)"
                className="rounded-md border border-red-400/30 bg-red-950/40 p-1.5 text-red-200 hover:bg-red-900/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {selectedBoundary && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-[#e9d9c3]">
                {BOUNDARY_STYLE_LABELS[selectedBoundary.style]}
              </span>
              <label className="flex items-center gap-1.5 text-[#cbbba6]">
                <span>Raio</span>
                <input
                  type="range"
                  min={0.65}
                  max={2.6}
                  step={0.05}
                  value={selectedBoundary.radius}
                  onChange={(e) =>
                    updateBoundary(selectedBoundary.id, { radius: Number(e.target.value) }, false)
                  }
                  aria-label="Ajustar raio do círculo de limite"
                  className="w-20 accent-[#d9b88f]"
                />
              </label>
              <button
                type="button"
                onClick={() => removeBoundary(selectedBoundary.id)}
                aria-label="Remover círculo de limite"
                className="rounded-md border border-red-400/30 bg-red-950/40 p-1.5 text-red-200 hover:bg-red-900/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {selectedPath && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-[#e9d9c3]">
                {PATH_STYLE_LABELS[selectedPath.style]}
              </span>
              <button
                type="button"
                onClick={() => removePath(selectedPath.id)}
                aria-label="Remover caminho selecionado"
                className="inline-flex items-center gap-1 rounded-md border border-red-400/30 bg-red-950/40 px-2 py-1 text-red-200 hover:bg-red-900/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remover</span>
              </button>
            </div>
          )}

          {selectedStandaloneLabel && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-[#e9d9c3]">
                Etiqueta: {selectedStandaloneLabel.text}
              </span>
              <button
                type="button"
                onClick={() => removeStandaloneLabel(selectedStandaloneLabel.id)}
                aria-label="Remover etiqueta selecionada"
                className="rounded-md border border-red-400/30 bg-red-950/40 p-1.5 text-red-200 hover:bg-red-900/60 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {groupSelectionIds.length > 1 && (
            <div className="flex items-center gap-1.5 text-xs text-amber-200">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{groupSelectionIds.length} em grupo</span>
              <button
                type="button"
                onClick={() =>
                  connectSelectedObjects(
                    groupSelectionIds[0],
                    groupSelectionIds[groupSelectionIds.length - 1],
                    'fio',
                  )
                }
                className={`rounded-md border px-2 py-1 cursor-pointer ${cardBtn}`}
              >
                Conectar
              </button>
            </div>
          )}
        </div>

        {/* Bottom Row: Active Tab Content (compact single-row scroll) */}
        <div className="px-3 py-2.5">
          {activeTab === 'personagens' && (
            <div className="flex items-center gap-2 overflow-x-auto territory-scroll pb-0.5">
              {OBJECT_CATALOG.filter((i) => i.category === 'personagem').map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => {
                    addObject(item);
                    soundscape.playWoodTap(
                      item.kind === 'figure_small' ? 1.25 : item.kind === 'figure_large' ? 0.85 : 1,
                    );
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${cardBtn}`}
                >
                  <Plus className="h-4 w-4 text-[#d9b88f] shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-semibold whitespace-nowrap">{item.label}</div>
                    <div className="text-[11px] text-[#baa993] whitespace-nowrap">
                      {item.description}
                    </div>
                  </div>
                </button>
              ))}
              <span className="ml-auto hidden lg:block text-[11px] text-[#a7957e] whitespace-nowrap pr-1">
                Dica: arraste na areia · Shift+clique para agrupar
              </span>
            </div>
          )}

          {activeTab === 'lugares' && (
            <div className="flex items-center gap-2 overflow-x-auto territory-scroll pb-0.5">
              {OBJECT_CATALOG.filter(
                (i) => i.category === 'lugar' || i.category === 'marcador',
              ).map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => {
                    addObject(item);
                    if (item.kind.startsWith('stone')) soundscape.playStoneSettle();
                    else soundscape.playWoodTap(0.95);
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${cardBtn}`}
                >
                  <Plus className="h-3.5 w-3.5 text-[#d9b88f] shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-semibold whitespace-nowrap">{item.label}</div>
                    <div className="text-[11px] text-[#baa993] whitespace-nowrap">
                      {item.description}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'limites' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto territory-scroll">
                {(['protecao', 'limite', 'acolhimento'] as BoundaryStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => {
                      addBoundary(style);
                      soundscape.playStoneSettle();
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${cardBtn}`}
                  >
                    <CircleDot className="h-4 w-4 text-[#d9b88f]" aria-hidden="true" />
                    <span>{BOUNDARY_STYLE_LABELS[style]}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSnapEnabled(!snapEnabled)}
                aria-pressed={snapEnabled}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  snapEnabled
                    ? 'border-amber-300/45 bg-[#3d3023] text-amber-100'
                    : cardBtn
                }`}
              >
                <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{snapEnabled ? 'Encaixe suave ativo' : 'Movimento livre'}</span>
              </button>
            </div>
          )}

          {activeTab === 'caminhos' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto territory-scroll">
                {(['areia', 'pedras', 'fio'] as PathStyle[]).map((style) => {
                  const active = pathDrawMode === style;
                  return (
                    <button
                      key={style}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPathDrawMode(active ? 'none' : style)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'border-amber-300 bg-[#d9b88f] text-[#221a12]'
                          : cardBtn
                      }`}
                    >
                      <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {active ? `Desenhando: ${PATH_STYLE_LABELS[style]}` : PATH_STYLE_LABELS[style]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] text-[#c7b6a0]">
                {pathDrawMode !== 'none'
                  ? 'Clique e arraste sobre a areia para traçar o caminho'
                  : 'Escolha um estilo para desenhar na areia'}
              </span>
            </div>
          )}

          {activeTab === 'etiquetas' && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyLabelToSelection(customLabelInput);
                    setCustomLabelInput('');
                  }}
                  className="flex flex-1 items-center gap-1.5"
                >
                  <label htmlFor="custom-label-input" className="sr-only">
                    Texto da etiqueta
                  </label>
                  <input
                    id="custom-label-input"
                    type="text"
                    value={customLabelInput}
                    onChange={(e) => setCustomLabelInput(e.target.value)}
                    placeholder={
                      selectedObject || selectedBoundary || selectedStandaloneLabel
                        ? 'Nomear seleção...'
                        : 'Nova etiqueta...'
                    }
                    maxLength={28}
                    className="w-32 sm:w-40 rounded-lg border border-[#b89b78]/30 bg-[#17130e] px-2.5 py-1.5 text-xs text-white placeholder:text-[#988773] focus:border-[#d9b88f] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                  >
                    Aplicar
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => setPlacingLabelMode(!placingLabelMode)}
                  aria-pressed={placingLabelMode}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    placingLabelMode
                      ? 'border-amber-300 bg-[#d9b88f] text-[#221a12]'
                      : cardBtn
                  }`}
                >
                  {placingLabelMode ? 'Na areia...' : 'Fixar'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowLabels(!showLabels)}
                  aria-pressed={showLabels}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                >
                  {showLabels ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto territory-scroll">
                {LABEL_SUGGESTIONS.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => applyLabelToSelection(word)}
                    className={`rounded-lg border px-2.5 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${cardBtn}`}
                  >
                    {word}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'composicoes' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Theme Switcher */}
              <div className="flex items-center gap-1 overflow-x-auto territory-scroll" role="group" aria-label="Visualização temática">
                {(Object.keys(THEME_PRESETS) as ThemePreset[]).map((presetKey) => {
                  const active = scene.theme === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => setTheme(presetKey)}
                      aria-pressed={active}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-amber-300 bg-[#d9b88f] text-[#221a12]'
                          : cardBtn
                      }`}
                    >
                      {THEME_PRESETS[presetKey].label}
                    </button>
                  );
                })}
              </div>

              {/* Save / Export / Clear */}
              <div className="flex flex-wrap items-center gap-1.5">
                <form onSubmit={handleSaveSubmit} className="flex items-center gap-1">
                  <label htmlFor="save-comp-name" className="sr-only">
                    Nome da composição
                  </label>
                  <input
                    id="save-comp-name"
                    type="text"
                    value={saveNameInput}
                    onChange={(e) => setSaveNameInput(e.target.value)}
                    placeholder="Nome da composição..."
                    maxLength={40}
                    className="w-36 rounded-lg border border-[#b89b78]/30 bg-[#17130e] px-2.5 py-1.5 text-xs text-white placeholder:text-[#988773] focus:border-[#d9b88f] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Salvar</span>
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => setReflectionOpen(true)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                >
                  <FolderHeart className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Salvas</span>
                </button>

                <button
                  type="button"
                  onClick={triggerExportImage}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Exportar imagem</span>
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${cardBtn}`}
                  >
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Limpar mesa</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        clearTable();
                        setConfirmClear(false);
                      }}
                      className="rounded-lg border border-red-400/50 bg-red-900/70 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap cursor-pointer"
                    >
                      Confirmar limpeza
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        restorePresetTable();
                        setConfirmClear(false);
                      }}
                      className={`rounded-lg border px-2 py-1.5 text-xs whitespace-nowrap cursor-pointer ${cardBtn}`}
                    >
                      Exemplo
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className={`rounded-lg border px-2 py-1.5 text-xs whitespace-nowrap cursor-pointer ${cardBtn}`}
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.section>
    </div>
  );
}
