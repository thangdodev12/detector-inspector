/** Command line handling: URL in, image file out. */
import { parseArgs } from "node:util";
import { NoNumericColumnError, numericValues, selectNumericColumn } from "./columnSelector.js";
import { FetchError, InvalidUrlError, fetchHtml } from "./fetcher.js";
import { UnsupportedFormatError, plotValues } from "./plotter.js";
import { extractTables, extractTitle } from "./tableExtractor.js";

const USAGE = `usage: wikiplot <wikipedia-url> [--output FILE] [--table N] [--column NAME]

Plot a numeric column of a Wikipedia table and save it as an image.

  -o, --output FILE  image file to write (default: output.png)
  --table N          1-based table number (default: first table with a numeric column)
  --column NAME      column header to plot (default: first numeric column)
  -h, --help         show this help`;

/** A user-facing problem with the page or the options. */
class PlotError extends Error {}

/** Pick a table and column from the page, plot it, and return a summary. */
export function run(pageHtml, output, { table, column } = {}) {
  const tables = extractTables(pageHtml);
  if (tables.length === 0) throw new PlotError("No tables found on the page");

  let candidates = tables.map((data, i) => [i + 1, data]);
  if (table !== undefined) {
    if (table < 1 || table > tables.length) {
      throw new PlotError(`There is no table ${table}: the page has ${tables.length} table(s)`);
    }
    candidates = [candidates[table - 1]];
  }

  // Without --table, try each table in order and use the first that works.
  let lastError;
  for (const [number, data] of candidates) {
    let chosen;
    try {
      chosen = selectNumericColumn(data, column);
    } catch (error) {
      if (!(error instanceof NoNumericColumnError)) throw error;
      lastError = error;
      continue;
    }
    const values = numericValues(data, chosen);
    const title = `${extractTitle(pageHtml)} (table ${number})`;
    const path = plotValues(values, output, { title, ylabel: chosen });
    return `Plotted ${values.length} values from column '${chosen}' of table ${number} -> ${path}`;
  }

  if (table === undefined && column === undefined) throw new PlotError("No table on the page has a numeric column");
  throw new PlotError(lastError.message);
}

function parseCommandLine(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      output: { type: "string", short: "o", default: "output.png" },
      table: { type: "string" },
      column: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return { help: true };
  if (positionals.length !== 1) throw new Error("exactly one URL is required");
  if (values.table !== undefined && !/^-?\d+$/.test(values.table)) {
    throw new Error(`--table must be a whole number, not '${values.table}'`);
  }
  const table = values.table === undefined ? undefined : Number(values.table);
  return { url: positionals[0], output: values.output, table, column: values.column };
}

/**
 * Run the program and return a process exit code
 * (0 = success, 1 = problem with the page, 2 = bad command line).
 *
 * `fetch`, `stdout` and `stderr` are injectable so tests can serve saved pages
 * instead of the web and capture what the user would see.
 */
export async function main(argv, { fetch = fetchHtml, stdout = console.log, stderr = console.error } = {}) {
  let args;
  try {
    args = parseCommandLine(argv);
  } catch (error) {
    stderr(`${USAGE}\nerror: ${error.message}`);
    return 2;
  }
  if (args.help) {
    stdout(USAGE);
    return 0;
  }

  try {
    const pageHtml = await fetch(args.url);
    stdout(run(pageHtml, args.output, args));
    return 0;
  } catch (error) {
    const expected = [InvalidUrlError, FetchError, PlotError, UnsupportedFormatError];
    if (!expected.some((type) => error instanceof type)) throw error;
    stderr(`error: ${error.message}`);
    return 1;
  }
}
