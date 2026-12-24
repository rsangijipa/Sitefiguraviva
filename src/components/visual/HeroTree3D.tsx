"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  readHeroTreeEnvironment,
  shouldMountHeroTree,
} from "./hero-tree-policy";
import styles from "./HeroTree3D.module.css";

function scheduleIdle(callback: () => void) {
  const idle = (
    window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    }
  ).requestIdleCallback;

  if (idle) {
    const id = idle(callback, { timeout: 1200 });
    return () => {
      (
        window as Window & { cancelIdleCallback?: (handle: number) => void }
      ).cancelIdleCallback?.(id);
    };
  }

  const timeout = window.setTimeout(callback, 200);
  return () => window.clearTimeout(timeout);
}

export default function HeroTree3D() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    if (!shouldMountHeroTree(readHeroTreeEnvironment(window, canvas))) {
      return;
    }

    let disposed = false;
    let cleanup: (() => void) | undefined;
    let cancelIdle: (() => void) | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;

      observer.disconnect();
      cancelIdle = scheduleIdle(() => {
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
    });

    observer.observe(stage);
    return () => {
      disposed = true;
      observer.disconnect();
      cancelIdle?.();
      cleanup?.();
    };
  }, []);

  return (
    <div ref={stageRef} className={styles.stage} data-tree-ready={ready}>
      {!ready && (
        <Image
          className={styles.fallback}
          fill
          unoptimized
          src="/assets/fv/hero-tree-poster.webp"
          alt="Árvore Figura Viva com folhas coloridas"
        />
      )}
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        role="img"
        aria-label="Árvore Figura Viva em 3D com o letreiro Instituto de Gestalt-terapia de Rondônia"
        aria-hidden={!ready}
      />
    </div>
  );
}
