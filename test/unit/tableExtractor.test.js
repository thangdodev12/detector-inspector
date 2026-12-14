import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { extractTables, extractTitle } from "../../src/tableExtractor.js";

const SIMPLE_PAGE = `
<html><head><title>Example - Wikipedia</title></head><body>
<h1 id="firstHeading">Example page</h1>
<table class="box-Multiple_issues"><tr><td>Maintenance banner, not data</td></tr></table>
<table class="wikitable sortable">
  <tr><th>Name</th><th>Score</th></tr>
  <tr><td>A</td><td>10</td></tr>
  <tr><td colspan="2"></td></tr>
  <tr><td>B</td><td>20</td></tr>
</table>
</body></html>`;

test("extracts only wikitable tables", () => {
  const tables = extractTables(SIMPLE_PAGE);
  assert.equal(tables.length, 1);
  assert.deepEqual(tables[0].columns, ["Name", "Score"]);
});

test("drops fully empty rows", () => {
  assert.equal(extractTables(SIMPLE_PAGE)[0].rows.length, 2);
});

test("flattens multi-row headers into one name", () => {
  const [table] = extractTables(`
    <table class="wikitable">
      <tr><th rowspan="2">Year</th><th colspan="2">Result</th></tr>
      <tr><th>Gold</th><th>Silver</th></tr>
      <tr><td>2000</td><td>5</td><td>3</td></tr>
    </table>`);
  assert.deepEqual(table.columns, ["Year", "Result Gold", "Result Silver"]);
});

test("repeats cells over their rowspan", () => {
  const [table] = extractTables(`
    <table class="wikitable">
      <tr><th>Athlete</th><th>Mark</th></tr>
      <tr><td rowspan="2">A</td><td>1</td></tr>
      <tr><td>2</td></tr>
    </table>`);
  assert.deepEqual(table.rows, [["A", "1"], ["A", "2"]]);
});

test("makes repeated column names unique", () => {
  const [table] = extractTables(`<table class="wikitable"><tr><th>Mark</th><th>Mark</th></tr></table>`);
  assert.deepEqual(table.columns, ["Mark", "Mark.1"]);
});

test("ignores hidden text such as sort keys", () => {
  const [table] = extractTables(`
    <table class="wikitable">
      <tr><th>Mark</th></tr>
      <tr><td><span style="display:none">0001</span>1.5 m</td></tr>
    </table>`);
  assert.deepEqual(table.rows, [["1.5 m"]]);
});

test("keeps words apart across a line break", () => {
  const [table] = extractTables(`<table class="wikitable"><tr><th>% of<br>world</th></tr></table>`);
  assert.deepEqual(table.columns, ["% of world"]);
});

test("returns an empty list for a page without tables", () => {
  assert.deepEqual(extractTables("<html><body><p>No tables here</p></body></html>"), []);
});

test("takes the title from the page heading", () => {
  assert.equal(extractTitle(SIMPLE_PAGE), "Example page");
});

test("finds the indoor and outdoor tables in the real fixture", () => {
  const html = readFileSync(new URL("../fixtures/womens_high_jump.html", import.meta.url), "utf8");
  const tables = extractTables(html);
  assert.deepEqual(tables.map((t) => t.rows.length), [39, 57]);
  for (const table of tables) assert.deepEqual(table.columns, ["Mark", "Athlete", "Date", "Venue"]);
});
