import assert from "node:assert/strict";
import test from "node:test";
import { readEngineeringPrefill } from "../lib/engineeringPrefill.js";

const copy = {
  materialOptions: ["Mineral", "Reciclaje", "Cemento", "Grano", "Otro"],
  targetOptions: ["Ferroso", "No ferroso", "Mezcla"],
  height: "Altura de instalación",
  target: "Metal objetivo"
};

test("the equipment selector accepts known options and displays dimensions with units", () => {
  assert.deepEqual(readEngineeringPrefill({
    selectionMaterial: "recycling",
    selectionTarget: "ferrous",
    beltWidthMm: "0800",
    heightMm: "150"
  }, copy), {
    material: "Reciclaje",
    targetMetal: "Ferroso",
    beltWidth: "800 mm",
    installationHeight: "150 mm",
    heightLabel: copy.height,
    targetLabel: copy.target
  });
});

test("the equipment selector ignores arbitrary values and accepts an undecided project", () => {
  assert.equal(readEngineeringPrefill({
    selectionMaterial: ["ore", "grain"],
    selectionTarget: "<script>",
    beltWidthMm: "1e3",
    heightMm: "20000",
    email: "buyer@example.invalid"
  }, copy), undefined);
  assert.equal(readEngineeringPrefill({}, copy), undefined);
  assert.equal(readEngineeringPrefill({ beltWidthMm: "720", heightMm: "-5" }, copy)?.installationHeight, "");
});
