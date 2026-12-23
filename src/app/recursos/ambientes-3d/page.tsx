import type { Metadata } from "next";
import BackToPreviousButton from "@/features/public-site/components/BackToPreviousButton";
import PublicPageHero from "@/features/public-site/components/PublicPageHero";
import PublicSiteFrame from "@/features/public-site/components/PublicSiteFrame";
import { ResourceCatalog } from "@/features/interactive-resources/v2/ResourceCatalog";

export const metadata: Metadata = {
  title: "Ambientes Imersivos",
  description:
    "Explore o Igarapé, o Ateliê do Gesto Lento, o Jardim dos Ciclos e outros cenários interativos do Instituto Figura Viva.",
  alternates: { canonical: "/recursos/ambientes-3d" },
};

export default function Ambientes3DPage() {
  return (
    <PublicSiteFrame>
      <PublicPageHero
        id="ambientes"
        title="Ambientes Imersivos"
        description="Toque a água do Igarapé, modele argila no ateliê ou explore outros cenários em 3D no seu ritmo."
        notice="Recursos educativos: não substituem acompanhamento profissional."
        backgroundImage="/assets/fv/heroes/recursos.webp"
        actions={<BackToPreviousButton fallbackHref="/recursos" />}
      />
      <ResourceCatalog view="3d" />
    </PublicSiteFrame>
  );
}
