import { products } from "@/data/products";

export const industrialImageRoot = "/images/industrial-home";
export const featuredEquipment = [
  { role: "overband", slug: "permanent-overband-magnetic-separator" },
  { role: "drum", slug: "dry-drum-magnetic-separator" },
  { role: "pulley", slug: "magnetic-head-pulley" },
  { role: "filter", slug: "magnetic-trap" },
  { role: "detector", slug: "dls-type-window-metal-detector" }
] as const;

// Match the actual source, so a new CMS photo never gets replaced by an old cutout.
const equipmentArt = new Map<string, string>();
for (const { slug, role } of [...featuredEquipment, { slug: "eccentric-eddy-current-separator", role: "eddy" }]) {
  const source = products.find(product => product.slug === slug)?.image;
  if (source) equipmentArt.set(source, `${industrialImageRoot}/${role}.webp`);
}

export function equipmentCutout(source: string) {
  return equipmentArt.get(source);
}
