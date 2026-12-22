import { BookOpen, Contrast, Crosshair, Redo2, Undo2, Volume2, VolumeX } from 'lucide-react';
import { soundscape } from '../audio/soundscape';
import { ImmersiveChrome } from '../immersive/ImmersiveChrome';
import { useTerritoryStore } from '../state/useTerritoryStore';

/** Barra superior padrão (Barra Imersiva) do Território dos Vínculos. */
export function HeaderBar({ onBack }: { onBack?: () => void }) {
  const pastCount = useTerritoryStore((s) => s.past.length);
  const futureCount = useTerritoryStore((s) => s.future.length);
  const undo = useTerritoryStore((s) => s.undo);
  const redo = useTerritoryStore((s) => s.redo);
  const audioEnabled = useTerritoryStore((s) => s.audioEnabled);
  const setAudioEnabled = useTerritoryStore((s) => s.setAudioEnabled);
  const highContrast = useTerritoryStore((s) => s.highContrast);
  const setHighContrast = useTerritoryStore((s) => s.setHighContrast);
  const setReflectionOpen = useTerritoryStore((s) => s.setReflectionOpen);
  const reflection = useTerritoryStore((s) => s.scene.reflection);
  const triggerResetCamera = useTerritoryStore((s) => s.triggerResetCamera);

  const toggleAudio = () => {
    const next = !audioEnabled;
    soundscape.setEnabled(next);
    setAudioEnabled(next);
    if (next) soundscape.playWoodTap(1.0);
  };

  return (
    <ImmersiveChrome
      title="Território dos Vínculos"
      subtitle="Proximidades, distâncias e pontos de apoio"
      accent="#d9b88f"
      back={onBack ? { label: 'Espaços', onClick: onBack } : undefined}
      actions={
        <>
          <button type="button" className="imv-btn" onClick={undo} disabled={pastCount === 0} title="Desfazer (Ctrl+Z)" aria-label="Desfazer última ação" style={pastCount === 0 ? { opacity: 0.4 } : undefined}>
            <Undo2 aria-hidden="true" />
            <span className="imv-label">Desfazer</span>
          </button>
          <button type="button" className="imv-btn imv-icon" onClick={redo} disabled={futureCount === 0} title="Refazer (Ctrl+Y)" aria-label="Refazer ação" style={futureCount === 0 ? { opacity: 0.4 } : undefined}>
            <Redo2 aria-hidden="true" />
          </button>
          <button type="button" className="imv-btn" onClick={triggerResetCamera} title="Centralizar visão">
            <Crosshair aria-hidden="true" />
            <span className="imv-label">Centralizar</span>
          </button>
          <button type="button" className={`imv-btn${audioEnabled ? ' is-active' : ''}`} onClick={toggleAudio} aria-pressed={audioEnabled} title={audioEnabled ? 'Som ligado' : 'Som desligado'}>
            {audioEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            <span className="imv-label">Som</span>
          </button>
          <button type="button" className={`imv-btn imv-icon${highContrast ? ' is-active' : ''}`} onClick={() => setHighContrast(!highContrast)} aria-pressed={highContrast} title="Alto contraste" aria-label="Alto contraste">
            <Contrast aria-hidden="true" />
          </button>
          <button type="button" className={`imv-btn${reflection.trim() ? ' is-active' : ''}`} onClick={() => setReflectionOpen(true)} title="Registro reflexivo e composições salvas">
            <BookOpen aria-hidden="true" />
            <span className="imv-label">Reflexão</span>
          </button>
        </>
      }
    />
  );
}
