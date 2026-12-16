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

export function readEngineeringPrefill(query, copy, labels = []) {
  const material = copy.materialOptions[menuIndex(engineeringMaterialIds, query?.selectionMaterial)] || "";
  const targetMetal = copy.targetOptions[menuIndex(engineeringTargetIds, query?.selectionTarget)] || "";
  const beltWidth = millimeters(query?.beltWidthMm);
  const installationHeight = millimeters(query?.heightMm);
  const bounded = (s,max) => typeof s === "string" && /^\d{1,6}(\.\d{1,4})?$/.test(s) && +s>0 && +s<=max ? s : "";
  const goal = menuIndex(["ferrous","detect","recover","minerals","review"], query?.goal);
  const feed = menuIndex(["dry","wet"], query?.feed);
  const details = {
    goal: goal<0 ? "" : labels[goal+1],
    industry: copy.industryNames?.[menuIndex(["0","1","2","3"],query?.sector)] || "",
    feed: feed<0 ? "" : labels[feed+9],
    depth: bounded(query?.depthMm,10000),
    capacity: bounded(query?.rate,999999)
  };
  const extra = Object.values(details).some(Boolean);
  if (!extra && !material && !targetMetal && !beltWidth && !installationHeight) return undefined;
  return { ...(extra ? details : {}), material, targetMetal, beltWidth, installationHeight, heightLabel: copy.height, targetLabel: copy.target };
}
