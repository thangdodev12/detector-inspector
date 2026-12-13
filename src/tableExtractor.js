/** Find the data tables in a Wikipedia page and load them as plain objects. */
import * as cheerio from "cheerio";

// Cell texts that mean "no value". They do not count against a numeric column.
const MISSING = new Set(["", "#N/A", "N/A", "NA", "n/a", "NaN", "nan", "NULL", "null", "None", "<NA>"]);

/**
 * Return every wikitable on the page, in page order, as
 * `{ columns: string[], rows: (string|null)[][] }`.
 *
 * Wikipedia marks data tables with the "wikitable" class. Other <table>s on a
 * page are layout: maintenance banners, infoboxes, navigation boxes.
 */
export function extractTables(pageHtml) {
  const $ = cheerio.load(pageHtml);
  // Invisible content (e.g. hidden sort keys) must not leak into cell text.
  $("style, script").remove();
  $("br").replaceWith("\n"); // otherwise the words either side run together
  $("[style]")
    .filter((_, el) => /display:\s*none/i.test($(el).attr("style")))
    .remove();

  return $("table.wikitable")
    .toArray()
    .map((table) => toTable($, table));
}

/** The article title, used to label the graph. */
export function extractTitle(pageHtml) {
  const $ = cheerio.load(pageHtml);
  const heading = $("h1#firstHeading").first().text().trim();
  if (heading) return heading;
  const title = $("title").first().text().trim();
  return title.replace(/ - Wikipedia$/, "") || "Wikipedia table";
}

function toTable($, table) {
  // Only this table's own rows, not those of tables nested inside its cells.
  const section = (selector) => $(table).children(selector).children("tr").toArray();
  const head = section("thead");
  const body = [...section("tbody"), ...section("tfoot")];

  // Without a <thead>, the leading rows made only of <th> are the header.
  if (head.length === 0) {
    while (body.length > 0 && $(body[0]).children("td").length === 0) head.push(body.shift());
  }

  const grid = expandSpans($, [...head, ...body]);
  const width = Math.max(0, ...grid.map((row) => row.length));
  const pad = (row) => Array.from({ length: width }, (_, i) => row[i] ?? "");

  const headerRows = grid.slice(0, head.length).map(pad).filter((row) => row.some(Boolean));
  const rows = grid
    .slice(head.length)
    .map((row) => pad(row).map((text) => (MISSING.has(text) ? null : text)))
    .filter((row) => row.some((cell) => cell !== null)); // drop empty rows

  return { columns: columnNames(headerRows, width), rows };
}

/**
 * Lay the cells out on a grid, repeating each cell over its rowspan and
 * colspan, which Wikipedia uses for repeated athletes or grouped headers.
 */
function expandSpans($, trs) {
  const grid = trs.map(() => []);
  trs.forEach((tr, r) => {
    let c = 0;
    for (const cell of $(tr).children("td, th").toArray()) {
      while (grid[r][c] !== undefined) c++; // taken by a rowspan from above
      const text = $(cell).text().replace(/\s+/g, " ").trim();
      const rowspan = Number.parseInt($(cell).attr("rowspan"), 10) || 1;
      const colspan = Number.parseInt($(cell).attr("colspan"), 10) || 1;
      for (let dy = 0; dy < rowspan && r + dy < grid.length; dy++) {
        for (let dx = 0; dx < colspan; dx++) grid[r + dy][c + dx] = text;
      }
      c += colspan;
    }
  });
  return grid;
}

/**
 * Join multi-row headers ("Result" over "Gold") into "Result Gold", and make
 * repeated names unique ("Mark", "Mark.1") so every column can be selected.
 */
function columnNames(headerRows, width) {
  const seen = new Map();
  return Array.from({ length: width }, (_, i) => {
    // rowspan headers repeat the same text on every level
    const parts = new Set(headerRows.map((row) => row[i]).filter(Boolean));
    // Name blank headers: by position without a header row, and "Unnamed: N" under a single one.
    const blank = headerRows.length === 0 ? String(i) : headerRows.length === 1 ? `Unnamed: ${i}` : "";
    const name = [...parts].join(" ") || blank;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return count === 0 ? name : `${name}.${count}`;
  });
}
