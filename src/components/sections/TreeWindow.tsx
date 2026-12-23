"use client";

import { useEffect, useRef, useState } from "react";
import { Expand, X } from "lucide-react";
import styles from "./HeroSection.module.css";

const TREE_SRC = "/ambientes-html/arvore-figura-viva.html";
const TITLE = "Árvore Figura Viva";

/** A árvore em tela cheia, na mesma janela dos recursos terapêuticos. */
export function TreeWindow() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const overflow = document.body.style.overflow;
    dialog?.showModal?.();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close?.();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={styles.expandTree}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        expandir experiencia
        <Expand size={16} aria-hidden="true" />
      </button>
      {open && (
        <dialog
          ref={dialogRef}
          className="fv-resource-overlay fv-resource-dialog"
          aria-labelledby="tree-window-title"
          data-lenis-prevent
          onCancel={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <div className="fv-resource-window">
            <header className="fv-resource-header">
              <button
                type="button"
                className="fv-resource-back"
                onClick={() => setOpen(false)}
              >
                <X size={20} aria-hidden="true" />
                <span>Fechar</span>
              </button>
              <div className="fv-resource-heading">
                <h1 id="tree-window-title">{TITLE}</h1>
              </div>
            </header>
            <div className="fv-resource-body overflow-hidden">
              <iframe
                className="block h-full w-full border-0"
                src={TREE_SRC}
                title={TITLE}
                allow="fullscreen; autoplay"
                allowFullScreen
              />
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
