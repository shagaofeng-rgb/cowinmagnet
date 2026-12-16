// Field positions refer to the original catalogue exports, not to a guessed
// reconstruction of row spans. Keep the raw import intact for engineering review.
const model = "Model", width = "Belt width (mm)", height = "Rated suspension height (mm)";
const depth = "Maximum bed depth (mm)", speed = "Maximum belt speed (m/s)", weight = "Weight (kg)";
const field = "Field reference", drive = "Drive power (≤ kW)";
const pipeline = ["Capacity limit (t/h)", "Pipe L × W × H (mm)", "Magnet L × W × H (mm)", "Flange (mm)", "Inclination", weight, "Material"];
const conveyor = [width, height, field, depth, "Excitation power¹", drive, speed, weight];
const verifiedColumns = {
  RCDD: conveyor, RCDC: conveyor,
  RCYB: [width, "Suspension height limit (mm)", speed, depth, weight, "Length L (mm)", "Width D (mm)", "Height H (mm)"],
  RCYA: pipeline, RCYF: pipeline,
  RCYG: ["Capacity (t/h)", field, "Discharge drive¹", "Power supply¹", "Mounting angle", "Speed (rpm)", weight, "L (mm)", "W (mm)", "H (mm)"],
  // The last sections of these tables have missing merged cells. Project
  // only the continuous prefix whose field positions are unambiguous.
  RCYD: [width, height, depth, "Minimum field (mT)", drive],
  RCDB: [width, height, "Minimum field (mT)", depth, "Excitation power (≤ kW)"],
  RCDA: [width, height, "Minimum field (mT)", depth],
  RCDE: [width, height, "Minimum field (mT)"],
  RCDF: [width, height, "Minimum field (mT)", depth, "Excitation power (≤ kW)", drive],
  RCYP: [width, height, depth, "Minimum field (mT)"]
};

export function referenceTable(product) {
  const labels = verifiedColumns[product.inquiryModel];
  if (!labels || !product.specificationTable) return null;
  // No unit, no quantitative comparison. Preserve that column in the source.
  const columns = [model, ...labels];
  const positions = columns.flatMap((label, i) => label.endsWith("¹") || label === field ? [] : [i]);
  const rows = product.specificationTable.rows.flatMap(raw => {
    if (!raw[0]?.startsWith(product.inquiryModel + "-") && !raw[0]?.startsWith(product.inquiryModel + "(")) return [];
    const cells = positions.map(i => String(raw[i] || "").trim().replaceAll("度","°").replaceAll("－","–").replace(/ o/g, "°").replace("粉状","Powder"));
    if (cells.some(value => /[\u3400-\u9fff]/u.test(value)) || !cells[1]) return [];
    return [cells];
  });
  const visible = positions.filter((_,i) => rows.some(r=>r[i]));
  if (!rows.length) return null;
  return { columns: visible.map(i=>columns[i]), rows: rows.map(row=>positions.flatMap((p,i)=>visible.includes(p) ? [row[i] || "—"] : [])) };
}

// The public query supplies only published and supplier-approved facts.
// Imported unreviewed fields in data/products.ts must never bypass that query.
export function technicalRecords(product, modelValue, approved, requested) {
  const rows = modelValue ? [{label: "Model / series", value: modelValue}] : [];
  for (const {label,value} of approved) {
    if (/^(model(?: (?:number|no\.?))?|型号)$/i.test(label.trim()) || /[\u3400-\u9fff]/u.test(label+value) || /^(?:available on request|tbd|n\/a|-+)$/i.test(value.trim())) continue;
    if (!rows.some(row => row.label===label && row.value===value)) rows.push({label,value});
  }
  const table = referenceTable(product);
  const published = [...rows, ...((table?.columns || []).map(label=>({label})))].map(r=>r.label.toLowerCase().split(" (")[0]);
  const pending = requested.filter(f=>!published.includes(f.toLowerCase()) && !(f.toLowerCase()==="model" && modelValue));
  return {rows,table,pending};
}
