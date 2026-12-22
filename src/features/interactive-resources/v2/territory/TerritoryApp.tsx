/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { HeaderBar } from './components/HeaderBar';
import { LabelOverlay } from './components/LabelOverlay';
import { ReflectionModal } from './components/ReflectionModal';
import { useTerritoryStore } from './state/useTerritoryStore';
import './territory.css';
import { TerritoryViewport } from './three/TerritoryViewport';

export default function App({ onBack }: { onBack?: () => void } = {}) {
  const [distanceHint, setDistanceHint] = useState<string | null>(null);
  const statusMessage = useTerritoryStore((s) => s.statusMessage);
  const setStatusMessage = useTerritoryStore((s) => s.setStatusMessage);
  const highContrast = useTerritoryStore((s) => s.highContrast);

  // Clear status message quietly after 2.8 seconds
  useEffect(() => {
    if (!statusMessage) return;
    const timer = window.setTimeout(() => {
      setStatusMessage('');
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [statusMessage, setStatusMessage]);

  // Global keyboard shortcuts (Undo/Redo, Rotate, Delete, Escape, H to toggle dock)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      const store = useTerritoryStore.getState();

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditingText) return;
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditingText) return;
        e.preventDefault();
        store.redo();
        return;
      }

      if (isEditingText) {
        if (e.key === 'Escape' && store.reflectionOpen) {
          store.setReflectionOpen(false);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (store.reflectionOpen) {
          store.setReflectionOpen(false);
        } else if (store.pathDrawMode !== 'none') {
          store.setPathDrawMode('none');
        } else if (store.placingLabelMode) {
          store.setPlacingLabelMode(false);
        } else {
          store.setSelection(null);
          store.clearGroupSelection();
        }
        return;
      }

      if (store.selection?.type === 'object') {
        const obj = store.scene.objects.find((o) => o.id === store.selection?.id);
        if (!obj) return;
        if (e.key.toLowerCase() === 'q') {
          e.preventDefault();
          store.updateObjectProps(obj.id, { rotationY: obj.rotationY - Math.PI / 8 }, true);
        } else if (e.key.toLowerCase() === 'e') {
          e.preventDefault();
          store.updateObjectProps(obj.id, { rotationY: obj.rotationY + Math.PI / 8 }, true);
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          store.removeObject(obj.id);
        }
      } else if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        store.selection
      ) {
        e.preventDefault();
        if (store.selection.type === 'boundary') {
          store.removeBoundary(store.selection.id);
        } else if (store.selection.type === 'path') {
          store.removePath(store.selection.id);
        } else if (store.selection.type === 'label') {
          store.removeStandaloneLabel(store.selection.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const objectCount = useTerritoryStore((s) => s.scene.objects.length);
  const theme = useTerritoryStore((s) => s.scene.theme);

  return (
    <main
      className={`relative isolate h-full w-full min-h-0 overflow-hidden ${
        highContrast ? 'bg-[#0e0c0a] text-white' : 'bg-[#1e1915] text-[#f4ede8]'
      }`}
      data-imv-scope
      data-objects-count={objectCount}
      data-theme={theme}
    >
      {/* Full-bleed 3D WebGL Sandtray */}
      <TerritoryViewport onDistanceHint={setDistanceHint} />

      {/* Projected 3D Paper Labels */}
      <LabelOverlay />

      {/* Minimal Editorial Header */}
      <HeaderBar onBack={onBack} />

      {/* Subtle Live Distance / Status Whisper (non-obstructive, accessible) */}
      {(distanceHint || statusMessage) && (
        <div
          role="status"
          aria-live="polite"
          className="imv-status imv-glass"
        >
          {distanceHint || statusMessage}
        </div>
      )}

      {/* Collapsible Floating Bottom Dock */}
      <BottomDock />

      {/* Optional Reflection & Saved Compositions Drawer */}
      <ReflectionModal />
    </main>
  );
}
