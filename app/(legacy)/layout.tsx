import SiteDocument from "@/app/SiteDocument";
export { metadata } from "@/app/SiteDocument";

export default function LegacyLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument>{children}</SiteDocument>;
}
