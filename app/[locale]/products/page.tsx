import Products, { generateMetadata as productMetadata } from "../catalog-results/view";

type Props = { params: Promise<{ locale: string }> };

// CMS and approved specification writes expire the data tags immediately.
export const revalidate = 1800;

export function generateMetadata({ params }: Props) {
  return productMetadata({ params });
}

export default function Page({ params }: Props) {
  return Products({ params });
}
