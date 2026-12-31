import Products, { generateMetadata as productMetadata } from "../../catalog-results/[slug]/view";

type Props = { params: Promise<{ locale: string; slug: string }> };

// CMS and approved specification writes expire the data tags immediately.
export const revalidate = 1800;

// Static on first request, including newly published slugs. No 6-language
// fan-out on each Git deployment. Supplied filters use the live sibling route.
export function generateStaticParams() { return []; }

export function generateMetadata({ params }: Props) {
  return productMetadata({ params });
}

export default function Page({ params }: Props) {
  return Products({ params });
}
