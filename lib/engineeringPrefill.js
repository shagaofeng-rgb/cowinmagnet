export const engineeringMaterialIds = ["ore", "recycling", "cement", "grain", "other"];
export const engineeringTargetIds = ["ferrous", "non-ferrous", "mixed"];

function menuIndex(values, raw) {
  return typeof raw === "string" ? values.indexOf(raw) : -1;
}

function millimeters(raw) {
  if (typeof raw !== "string" || !/^\d{1,5}$/.test(raw)) return "";
  const value = Number(raw);
  return value > 0 && value <= 10000 ? `${value} mm` : "";
}

export function readEngineeringPrefill(query, copy) {
  const material = copy.materialOptions[menuIndex(engineeringMaterialIds, query?.selectionMaterial)] || "";
  const targetMetal = copy.targetOptions[menuIndex(engineeringTargetIds, query?.selectionTarget)] || "";
  const beltWidth = millimeters(query?.beltWidthMm);
  const installationHeight = millimeters(query?.heightMm);
  if (!material && !targetMetal && !beltWidth && !installationHeight) return undefined;
  return { material, targetMetal, beltWidth, installationHeight, heightLabel: copy.height, targetLabel: copy.target };
}
