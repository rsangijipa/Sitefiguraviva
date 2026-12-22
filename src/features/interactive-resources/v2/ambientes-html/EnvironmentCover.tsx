"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ImageIcon } from "lucide-react";
import type { StandaloneEnvironment } from "./catalog";

/**
 * Capa do card. Mostra a imagem de `cover` quando ela existe; senão, um fundo
 * em degradê com o espaço reservado (o caminho esperado só aparece fora de produção).
 */
export function EnvironmentCover({ item }: { item: StandaloneEnvironment }) {
  const [missing, setMissing] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A imagem renderizada no servidor pode falhar antes da hidratação, e o onError se perde.
    const element = image.current;
    if (element && element.complete && element.naturalWidth === 0) setMissing(true);
  }, [item.cover]);
  const style = { "--fv-envhtml-a": item.tint[0], "--fv-envhtml-b": item.tint[1] } as CSSProperties;
  return <div className="fv-envhtml-cover" style={style} data-slot={item.cover}>
    {!missing && <img ref={image} src={item.cover} alt="" loading="lazy" decoding="async" onError={() => setMissing(true)} />}
    {missing && <span className="fv-envhtml-cover-empty" aria-hidden="true">
      <ImageIcon size={22} />
      {process.env.NODE_ENV !== "production" && <code>{item.cover.replace("/brand/recursos/", "")}</code>}
    </span>}
  </div>;
}
