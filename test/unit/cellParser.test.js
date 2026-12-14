// Each case is a real-world cell shape we have seen on Wikipedia pages.
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNumber } from "../../src/cellParser.js";

const numeric = [
  ["42", 42],
  ["3.14", 3.14],
  ["-7.5", -7.5],
  ["−7.5", -7.5], // Unicode minus sign, used by Wikipedia
  ["1.46 m", 1.46], // unit suffix
  ["1.46 m (4 ft 9+1⁄4 in)", 1.46], // conversion in brackets is ignored
  ["1.70 m (5 ft 6+3⁄4 in)*", 1.7], // annotation symbol
  ["2.10[4]", 2.1], // footnote marker
  ["12,345,678", 12345678], // thousands separators
  ["$1,200", 1200], // currency prefix
  ["45%", 45],
  ["  9.58 s  ", 9.58], // surrounding whitespace
  [5, 5], // already a number
  [0, 0],
];

const nonNumeric = [
  "",
  "   ",
  null,
  undefined,
  NaN,
  "Mildred Wiley (USA)", // text
  "13 February 1926", // a date is not a measurement
  "Englewood, New Jersey[1][3]",
  "1.2.3", // version-like strings
  "—", // dash used for "no value"
];

for (const [raw, expected] of numeric) {
  test(`parses ${JSON.stringify(raw)}`, () => assert.equal(parseNumber(raw), expected));
}

for (const raw of nonNumeric) {
  test(`returns null for ${String(raw)}`, () => assert.equal(parseNumber(raw), null));
}
