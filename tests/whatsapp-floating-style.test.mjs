import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("WhatsApp floating action stays visible at the right-side midpoint across desktop and mobile", async () => {
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const floatingBlock = css.match(/\.whatsapp-float \{\s*position: fixed;([\s\S]*?)\n\}/)?.[1] || "";

  assert.match(floatingBlock, /top:\s*50%/);
  assert.match(floatingBlock, /right:\s*max\(28px/);
  assert.match(floatingBlock, /bottom:\s*auto/);
  assert.match(floatingBlock, /animation:\s*whatsappFloatAttention/);
  assert.match(css, /@media \(max-width: 430px\) \{[\s\S]*?\.whatsapp-float \{\s*display:\s*inline-flex/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test("the home and interior styles do not override the floating contact position or visibility", async () => {
  const styles = await Promise.all(["globals", "interiors", "industrial-home"].map(name =>
    readFile(new URL(`../app/${name}.css`, import.meta.url), "utf8")
  ));
  const rules = styles.join("\n").match(/\.whatsapp-float\s*\{[^}]*\}/g) || [];
  assert.ok(rules.length);
  for (const rule of rules) {
    assert.doesNotMatch(rule, /display:\s*none|visibility:\s*hidden|top:\s*auto|bottom:\s*(?!\s*auto)[^;\s]+/);
  }
  assert.match(styles[0], /\.whatsapp-float\s*\{[^}]*transform:\s*translateY\(-50%\)/);
});
