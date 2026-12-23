"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./HeroTree3D.module.css";

export default function HeroTree3D() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;

      observer.disconnect();
      void import("./hero-tree-scene")
        .then(({ mountHeroTree }) => {
          if (disposed) return;

          cleanup = mountHeroTree(
            stage,
            () => {
              if (!disposed) setReady(true);
            },
            () => {
              if (!disposed) setReady(false);
            },
          );
        })
        .catch(() => {
          if (!disposed) setReady(false);
        });
    });

    observer.observe(stage);
    return () => {
      disposed = true;
      observer.disconnect();
      cleanup?.();
    };
  }, []);

  return (
    <div ref={stageRef} className={styles.stage} data-tree-ready={ready}>
      <div className={styles.fallback} aria-hidden="true" data-visible={!ready}>
        <Image
          className={styles.poster}
          fill
          priority
          unoptimized
          src="/assets/fv/hero-tree-poster.webp"
          alt=""
        />
      </div>
      <canvas
        className={styles.canvas}
        role="img"
        aria-label="Árvore Figura Viva em 3D com o letreiro Instituto de Gestalt-terapia de Rondônia"
        aria-hidden={!ready}
      />
    </div>
  );
}
