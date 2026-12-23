import { DEFAULT_HOME, type HomeSettings } from "@/lib/site-content";
import { DEFAULT_CONFIG, type ConfigSettings } from "@/lib/siteSettings";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";
import HeroAmbience from "../visual/HeroAmbience";
import HeroTree3D from "../visual/HeroTree3D";
import styles from "./HeroSection.module.css";

export default function HeroSection({
  content = DEFAULT_HOME,
  config = DEFAULT_CONFIG,
}: {
  content?: HomeSettings;
  config?: ConfigSettings;
}) {
  const whatsappNumber = (config.whatsappNumber || "").replace(/\D/g, "");
  const hasShortTitle =
    content.heroTitle.trim().toLocaleLowerCase("pt-BR") ===
    DEFAULT_HOME.heroAccent.toLocaleLowerCase("pt-BR");
  const heroTitle = hasShortTitle ? DEFAULT_HOME.heroTitle : content.heroTitle;
  const heroAccent = hasShortTitle
    ? DEFAULT_HOME.heroAccent
    : content.heroAccent;

  return (
    <header className={`fv-bg fv-bg-hero ${styles.hero}`} data-home-hero>
      <div className={styles.imageBackdrop} aria-hidden="true" />
      <div className={styles.environment} aria-hidden="true">
        <HeroAmbience />
      </div>
      <div className={styles.layout}>
        <div className={styles.copy}>
          <h1 className="font-serif font-bold text-primary mb-6 text-balance tracking-tight leading-[1.08] text-[clamp(1.85rem,3.8vw,2.9rem)] max-w-[22ch]">
            {heroTitle}
            {heroAccent && heroAccent.trim() !== heroTitle.trim() && (
              <span className="mt-2 block text-gold font-light italic text-[0.82em]">
                {heroAccent}
              </span>
            )}
          </h1>

          <p className="mb-8 max-w-xl text-lg font-light leading-relaxed text-text/75 md:text-xl">
            {content.heroDescription}
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {whatsappNumber ? (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(config.whatsappMessage || "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex items-center justify-center gap-4 overflow-hidden rounded-md bg-primary px-8 py-4 text-white transition-colors hover:bg-primary-dark active:scale-[0.98]"
              >
                <div className="relative z-10 flex items-center gap-3">
                  <span className="font-bold uppercase tracking-[0.15em] text-[13px]">
                    Falar com Consultora
                  </span>
                  <ArrowRight
                    size={20}
                    className="group-hover:translate-x-1.5 transition-transform duration-300"
                  />
                </div>
              </a>
            ) : (
              <a
                href="/formacoes"
                className="group relative flex items-center justify-center gap-4 overflow-hidden rounded-md bg-primary px-8 py-4 text-white transition-colors hover:bg-primary-dark active:scale-[0.98]"
              >
                <span className="font-bold uppercase tracking-[0.15em] text-[13px]">
                  Conhecer as formações
                </span>
                <ArrowRight size={20} aria-hidden="true" />
              </a>
            )}

            <a
              href="/formacoes"
              className="group flex items-center justify-center gap-4 rounded-md border border-border bg-paper px-8 py-4 text-primary transition-colors hover:border-igarape hover:bg-areia active:scale-[0.98]"
            >
              <span className="font-bold uppercase tracking-[0.15em] text-[13px]">
                Ver Formações
              </span>
              <Sparkles
                size={18}
                className="text-muted transition-all group-hover:rotate-12 group-hover:text-primary"
              />
            </a>
          </div>
        </div>

        <div className={styles.visual} data-hero-tree>
          <div className={styles.treePreview}>
            <HeroTree3D />
          </div>
          <a
            href="/ambientes-html/arvore-figura-viva.html"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.expandTree}
          >
            expandir experiencia
            <ExternalLink size={16} aria-hidden="true" />
            <span className="sr-only"> (abre em outra aba ou janela)</span>
          </a>
        </div>
      </div>
    </header>
  );
}
