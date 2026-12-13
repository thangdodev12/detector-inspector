/**
 * Decide which column of a table holds the numbers worth plotting.
 *
 * A table is `{ columns: string[], rows: (string|number|null)[][] }`.
 */
import { parseNumber } from "./cellParser.js";

// A column counts as numeric when at least this share of its non-empty cells
// parse as numbers. Below 100% so the odd "n/a" or "—" does not disqualify it.
export const MIN_NUMERIC_RATIO = 0.8;
// A graph of fewer points than this says nothing.
export const MIN_VALUES = 2;
// Columns that are numeric but only number the rows; plotting them would just
// draw a straight line. Compared case-insensitively.
const INDEX_LIKE_HEADERS = new Set(["#", "no", "no.", "nr", "rank", "pos", "pos.", "position", "year", "season"]);

/** No column (or not the requested one) can be plotted. */
export class NoNumericColumnError extends Error {}

const normalise = (header) => header.trim().toLowerCase();

const cellsAt = (table, index) => table.rows.map((row) => row[index]);

function isNumericColumn(cells) {
  const filled = cells.filter((c) => c !== null && c !== undefined && String(c).trim() !== "");
  const parsed = filled.filter((c) => parseNumber(c) !== null);
  return parsed.length >= MIN_VALUES && parsed.length / filled.length >= MIN_NUMERIC_RATIO;
}

/**
 * Return the name of the column to plot.
 *
 * With `preferred` the user's choice wins, as long as it exists and is numeric.
 * Otherwise the left-most numeric column that is not an index-like column
 * (Rank, Year, ...) is chosen: on Wikipedia the main measurement is usually
 * near the left.
 */
export function selectNumericColumn(table, preferred) {
  if (preferred !== undefined) {
    const index = table.columns.findIndex((c) => normalise(c) === normalise(preferred));
    if (index === -1) {
      throw new NoNumericColumnError(
        `Column '${preferred}' not found. Available columns: ${table.columns.join(", ")}`,
      );
    }
    if (!isNumericColumn(cellsAt(table, index))) {
      throw new NoNumericColumnError(`Column '${table.columns[index]}' is not a numeric column`);
    }
    return table.columns[index];
  }

  const chosen = table.columns.find(
    (column, index) => !INDEX_LIKE_HEADERS.has(normalise(column)) && isNumericColumn(cellsAt(table, index)),
  );
  if (chosen === undefined) throw new NoNumericColumnError("The table has no numeric column to plot");
  return chosen;
}

/** Parsed values of `column` in table order, skipping unparseable cells. */
export function numericValues(table, column) {
  return cellsAt(table, table.columns.indexOf(column))
    .map(parseNumber)
    .filter((v) => v !== null);
}
