import assert from "node:assert/strict";
import { test } from "node:test";
import { NoNumericColumnError, numericValues, selectNumericColumn } from "../../src/columnSelector.js";

// Build a table from {header: cells}.
const tableOf = (data) => {
  const cells = Object.values(data);
  return { columns: Object.keys(data), rows: cells[0].map((_, r) => cells.map((column) => column[r])) };
};

test("picks the measurement column over text and dates", () => {
  const table = tableOf({
    Mark: ["1.46 m (4 ft 9 in)", "1.485 m", "1.524 m"],
    Athlete: ["A (USA)", "B (USA)", "C (GBR)"],
    Date: ["20 May 1922", "26 May 1923", "11 July 1925"],
  });
  assert.equal(selectNumericColumn(table), "Mark");
});

test("skips index-like columns such as Rank", () => {
  const table = tableOf({ Rank: ["1", "2", "3"], Country: ["X", "Y", "Z"], Population: ["1,000", "900", "800"] });
  assert.equal(selectNumericColumn(table), "Population");
});

test("tolerates a few unparseable cells", () => {
  // One bad cell in five is still a numeric column (80% threshold).
  assert.equal(selectNumericColumn(tableOf({ Value: ["1", "2", "—", "4", "5"] })), "Value");
});

test("rejects a column that is mostly text", () => {
  assert.throws(() => selectNumericColumn(tableOf({ Mixed: ["1", "x", "y", "z"] })), NoNumericColumnError);
});

test("empty cells do not count against a column", () => {
  assert.equal(selectNumericColumn(tableOf({ Value: [null, "1", "2", null, "3"] })), "Value");
});

test("needs at least two values to plot", () => {
  assert.throws(() => selectNumericColumn(tableOf({ Value: ["1", null, null] })), NoNumericColumnError);
});

test("uses an explicitly requested column, case-insensitively", () => {
  const table = tableOf({ Height: ["1", "2"], Weight: ["3", "4"] });
  assert.equal(selectNumericColumn(table, "weight"), "Weight");
});

test("requires a requested column to exist and be numeric", () => {
  const table = tableOf({ Name: ["a", "b"], Value: ["1", "2"] });
  assert.throws(() => selectNumericColumn(table, "Missing"), /Missing/);
  assert.throws(() => selectNumericColumn(table, "Name"), /Name/);
});

test("numericValues drops cells that cannot be parsed", () => {
  assert.deepEqual(numericValues(tableOf({ Value: ["1.5 m", null, "—", "2.5 m"] }), "Value"), [1.5, 2.5]);
});
