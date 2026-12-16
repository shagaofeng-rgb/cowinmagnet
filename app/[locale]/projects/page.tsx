import type { Metadata } from "next";
import { applications } from "@/data/applications";
import { catalogMetadata } from "@/lib/catalogMetadata";
import { LocalizedProjectsPage, PROJECTS_PER_PAGE } from "@/components/InnerCompanyPages";
import { getDictionary, isLocale, type Locale } from "@/lib/i18n";

type PageProps = { params: Promise<{ locale: string }>; searchParams?: Promise<{ page?: string; industry?: string }> };

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const current = isLocale(locale) ? locale : "en";
  const t = getDictionary(current);
  const count = current === "en" ? applications.reduce((sum, app) => sum + app.scenarios.length, 0) : applications.length;
  return catalogMetadata(current, "/projects", t.projects.seoTitle, t.projects.metaDescription, await searchParams, count, PROJECTS_PER_PAGE);
}

export default async function Page({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const query = await searchParams;
  return <LocalizedProjectsPage locale={(isLocale(locale) ? locale : "en") as Locale} requestedPage={query?.page} industry={query?.industry} />;
}
