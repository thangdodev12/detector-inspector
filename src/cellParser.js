/**
 * Turn a single raw table cell into a number, or `null` if it is not one.
 *
 * Wikipedia cells are written for humans, e.g. "1.46 m (4 ft 9+1/4 in)[1]".
 * We treat a cell as numeric only when, after removing decorations, it is a
 * single number with at most a short unit around it. That rule is deliberately
 * strict: a date such as "13 February 1926" contains numbers but is not a
 * measurement, and letting it through would make text columns look numeric.
 */

// "[1]", "[a]", "[citation needed]"
const FOOTNOTE = /\[[^\]]*\]/g;
// Anything in brackets is treated as a secondary representation
// (unit conversion, note) of the primary value.
const PARENTHESISED = /\([^)]*\)/g;
// Digits grouped by thousands: "12,345,678"
const THOUSANDS = /(?<=\d),(?=\d{3}\b)/g;
// Optional currency prefix, one number, optional short unit (m, kg, s, %, °C),
// optional marker such as "*" or "+" that Wikipedia uses to flag a row.
const NUMBER_WITH_UNIT = /^[$€£¥]?\s*(?<number>-?\d+(?:\.\d+)?)\s*(?:[A-Za-z%°]{1,5}\.?)?\s*[*+†‡#]*$/;

/** Return the primary numeric value of `cell` or `null`. */
export function parseNumber(cell) {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === "number") return Number.isNaN(cell) ? null : cell;

  const text = String(cell)
    .replace(FOOTNOTE, "")
    .replace(PARENTHESISED, "")
    .replaceAll("−", "-") // Unicode minus sign
    .replace(THOUSANDS, "")
    .trim();

  const match = NUMBER_WITH_UNIT.exec(text);
  return match ? Number(match.groups.number) : null;
}
