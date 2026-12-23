import assert from "node:assert/strict";
import { test } from "node:test";
import { nearest } from "./nearest.js";

const pages = ["slider", "range-slider", "switch", "tabs", "colour-swatches", "date-picker", "dial"].map((slug) => ({ slug }));
const meant = (path) => nearest(path, pages)?.slug;

test("a slip in a component's name still finds it", () => {
  assert.equal(meant("/docs/slidr"), "slider");
  assert.equal(meant("/docs/Date_Picker"), "date-picker");
  assert.equal(meant("/docs/color-swatches"), "colour-swatches");
  assert.equal(meant("/switches"), "switch");
  assert.equal(meant("/docs/tab"), "tabs");
});

test("anything else gets no guess", () => {
  for (const path of ["/", "/pricing", "/docs/button", "/blog/hello", "/x"]) assert.equal(meant(path), undefined, path);
});
