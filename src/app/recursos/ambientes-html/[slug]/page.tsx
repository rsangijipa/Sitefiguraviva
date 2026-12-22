import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IMMERSIVE_3D_PATH } from "@/components/resources/resourceCatalog";
import { standaloneEnvironments, findStandaloneEnvironment, standaloneEnvironmentHref, standaloneEnvironmentSrc } from "@/features/interactive-resources/v2/ambientes-html/catalog";
import { StandaloneEnvironmentViewer } from "@/features/interactive-resources/v2/ambientes-html/StandaloneEnvironmentViewer";

interface PageProps { params: Promise<{ slug: string }> }

export const dynamicParams = false;
export function generateStaticParams() { return standaloneEnvironments.map(item => ({ slug: item.slug })); }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const item = findStandaloneEnvironment((await params).slug);
  if (!item) return { robots: { index: false, follow: false } };
  return { title: item.title, description: item.description, alternates: { canonical: standaloneEnvironmentHref(item) } };
}

export default async function StandaloneEnvironmentPage({ params }: PageProps) {
  const item = findStandaloneEnvironment((await params).slug);
  if (!item) notFound();
  return <StandaloneEnvironmentViewer item={item} src={standaloneEnvironmentSrc(item)} returnTo={IMMERSIVE_3D_PATH} />;
}
