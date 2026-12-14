import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { UnsupportedFormatError, plotValues } from "../../js/src/plotter.js";

const dir = mkdtempSync(join(tmpdir(), "wikiplot-"));
after(() => rmSync(dir, { recursive: true, force: true }));

const labels = { title: "T", ylabel: "Y" };

for (const [extension, signature] of [["png", "\x89PNG"], ["jpg", "\xff\xd8\xff"], ["pdf", "%PDF"], ["svg", "<?xml"]]) {
  test(`writes a .${extension} image, following the file extension`, () => {
    const out = plotValues([1, 2, 1.5], join(dir, `chart.${extension}`), labels);
    assert.equal(readFileSync(out).subarray(0, signature.length).toString("latin1"), signature);
  });
}

test("creates missing output directories", () => {
  assert.ok(existsSync(plotValues([1, 2], join(dir, "a", "b", "chart.png"), labels)));
});

test("refuses to plot nothing", () => {
  assert.throws(() => plotValues([], join(dir, "empty.png"), labels), /Nothing to plot/);
});

test("refuses an unknown file extension", () => {
  assert.throws(() => plotValues([1, 2], join(dir, "chart.gif"), labels), UnsupportedFormatError);
});
