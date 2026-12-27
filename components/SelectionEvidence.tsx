import Link from "next/link";

const conveyor = ["Conveyor layout", "Belt width and burden depth (mm), belt speed (m/s), feed rate (t/h)","Show the distance from the working face to the belt and separately to the highest load."];
const wet = ["Slurry circuit","Dry solids (t/h), flow (m³/h), solids by mass (%) and particle size (µm)","Identify the target mineral. Keep separate samples of the feed, concentrate and tailings."];
const specific:Record<string,string[]> = {
  "rcyd-type-permanent-magnet-self-dumping-iron-remover":["Continuous steel removal",conveyor[1],"The permanent core supplies the field. The discharge belt needs a drive and room for a reject chute. Check pickup with steel near the bottom of the burden. The blue home illustration and the catalogue photo are visual references. Confirm the supplied configuration on a drawing."],
  "rcdb-type-self-cooling-plate-electromagnetic-iron-remover":["Planned cleaning stops",conveyor[1]+", available supply (V) and duty cycle (%)","An energised plate holds iron until cleaning. Identify where the captured steel can be removed during an isolated stop. Compare RCDD if the line cannot stop for cleaning."],
  "wet-drum-magnetic-separator":["Low-intensity magnetic separation trial",wet[1],"For a magnetite slurry, run the same feed through the proposed CTB, CTS or CTN arrangement. Compare concentrate grade and recovery together. A tank arrangement alone does not determine performance."],
  "rcdd-type-self-cooling-self-dumping-electromagnetic-iron-remover":["Self-cleaning electromagnetic layout",conveyor[1]+", supply (V) and operating hours per shift","Allow for excitation, belt drive and service access. Check the discharge path for the longest expected steel piece."],
};
function basis(slug:string, category:string) {
  if (specific[slug]) return specific[slug];
  if (/lifting|hoist/.test(slug)) return ["Load handling","Piece dimensions (mm), weight (kg), temperature (°C) and duty cycle (%)","Describe surface condition, shape and air gaps. Obtain an approved lifting plan and rated capacity for the actual load."];
  if (/detector|detecting/.test(slug)) return ["Detector opening","Loaded envelope (mm), speed (m/s), test pieces by metal and diameter (mm)","Identify the detection point and the separate stop or reject mechanism. Test the least favourable location in the loaded aperture."];
  if (/eddy|sorting/.test(slug)) return ["Sorting trial","Size fractions (mm), feed rate (t/h), target and residual metal (kg)","Separate loose steel upstream. Compare recovery and purity for each size and shape."];
  if (/filter|grid|bar-|pipeline|trap|drawer|grate|rod/.test(slug)) return ["Flow and access","Connection size (mm), temperature (°C), flow (m³/h or t/h)","Identify the process medium, contact materials and cleaning method. Show the space needed to withdraw the magnetic assembly."];
  if (/wet|slurry|tailing|ctb-|cts-|ctn-/.test(slug)) return wet;
  if (/Suspended/.test(category) || /pulley|belt|overband|suspended/.test(slug)) return conveyor;
  return ["Feed and separation trial","Particle size (mm), moisture (%), throughput (t/h), available space (mm)","Describe how the feed is distributed and which fraction should be recovered. Record both outputs using the same sampling interval."];
}
export function SelectionEvidence({slug,category}:{slug:string;category:string}) {
  const [heading, inputs, limit] = basis(slug,category);
  return <aside className="selection-evidence">
    <h3>{heading}</h3><p>{limit}</p>
    <dl><dt>Measurements to send</dt><dd>{inputs}.</dd><dt>Confirmation basis</dt>
    <dd>Site measurements and a reviewed drawing or sample trial. These are inputs for sizing. Confirm the model and operating limits in the quotation.</dd></dl>
    <Link href="/en/engineering#downloads">Download a site survey or trial record →</Link>
  </aside>;
}
