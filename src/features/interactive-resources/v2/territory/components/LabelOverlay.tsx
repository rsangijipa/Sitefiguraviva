import { useTerritoryStore } from '../state/useTerritoryStore';

export function LabelOverlay() {
  const screenAnchors = useTerritoryStore((s) => s.screenAnchors);
  const showLabels = useTerritoryStore((s) => s.showLabels);
  const highContrast = useTerritoryStore((s) => s.highContrast);
  const setSelection = useTerritoryStore((s) => s.setSelection);
  const setActiveTab = useTerritoryStore((s) => s.setActiveTab);

  if (!showLabels || screenAnchors.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      aria-label="Etiquetas no território"
    >
      {screenAnchors.map((anchor) => {
        if (!anchor.visible) return null;
        return (
          <button
            key={`${anchor.kind}_${anchor.id}`}
            type="button"
            onClick={() => {
              setSelection({ type: anchor.kind, id: anchor.id });
              setActiveTab('etiquetas');
            }}
            style={{
              transform: `translate3d(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px, 0) translate(-50%, -100%)`,
            }}
            aria-label={`Etiqueta ${anchor.text}${anchor.subtitle ? ` em ${anchor.subtitle}` : ''}`}
            className={`pointer-events-auto absolute top-0 left-0 flex flex-col items-center cursor-pointer transition-opacity focus-visible:outline-2 focus-visible:outline-amber-300 ${
              anchor.selected ? 'z-20' : 'z-10'
            }`}
          >
            <span
              className={`rounded-md border px-2.5 py-1 text-xs font-medium tracking-normal shadow-md whitespace-nowrap ${
                highContrast
                  ? anchor.selected
                    ? 'bg-amber-300 text-[#0d0a07] border-white'
                    : 'bg-[#0f0d0b] text-white border-white/80'
                  : anchor.selected
                    ? 'bg-[#f8f1e4] text-[#261d14] border-[#b4834b] ring-2 ring-[#d9aa6c]/60'
                    : 'bg-[#f2eadc]/95 text-[#30261c] border-[#bfa688]/70 hover:bg-[#faf4e8]'
              }`}
            >
              {anchor.text}
            </span>
            <span
              className={`h-2.5 w-px ${
                highContrast ? 'bg-white/80' : 'bg-[#d8c7b0]/75'
              }`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
