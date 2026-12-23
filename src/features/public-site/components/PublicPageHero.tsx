"use client";
import type { ReactNode } from "react";
import { useSiteContent } from "../content/SiteContentContext";
import Image from "next/image";
import styles from "./PublicPageHero.module.css";
interface PublicPageHeroProps {
  /** Página em Configurações: textos e imagem salvos substituem os daqui. */
  id?: string;
  eyebrow?: string;
  title: string;
  description?: string;
  notice?: ReactNode;
  actions?: ReactNode;
  visual?: ReactNode;
  backgroundImage?: string;
}
export default function PublicPageHero({
  id,
  eyebrow,
  title: defaultTitle,
  description: defaultDescription,
  notice,
  actions,
  visual,
  backgroundImage: defaultImage,
}: PublicPageHeroProps) {
  const { texts, images } = useSiteContent();
  const title = (id && texts[`${id}.heroTitle`]) || defaultTitle;
  const description =
    (id && texts[`${id}.heroDescription`]) || defaultDescription;
  const backgroundImage =
    (id && images[id === "ambientes" ? "recursos" : id]) || defaultImage;
  return (
    <header
      className={`${styles.hero} ${backgroundImage ? styles.hasBackground : ""}`}
      data-public-hero
    >
      {backgroundImage && (
        <div className={styles.artwork} aria-hidden="true">
          <Image
            src={backgroundImage}
            alt=""
            fill
            sizes="100vw"
            priority
            className="object-cover object-right"
          />
        </div>
      )}
      <div className={styles.layout}>
        <div className={styles.copy}>
          {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
          {notice && <p className={styles.notice}>{notice}</p>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
        {visual && <div className={styles.visual}>{visual}</div>}
      </div>
    </header>
  );
}
