# wikiplot: graph a Wikipedia table

`wikiplot` takes a Wikipedia URL, finds a table on the page, picks a numeric column, plots its values and saves the graph as an image file.

```
node src/index.js "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
Plotted 39 values from column 'Mark' of table 1 -> output.png
```

![Sample output](docs/sample_output.png)

---

## 1. Quick start

You need **Node.js 22.1 or newer** ([nodejs.org](https://nodejs.org/)). Check it with `node --version`.

All commands below are run from this folder, and are the same on Windows, macOS and Linux.

```bash
npm install
```

This installs the libraries into `node_modules/`, so nothing is installed system-wide. Run `npm link` as well if you want a `wikiplot` command.

## 2. Running the program

```bash
node src/index.js <wikipedia-url> [--output FILE] [--table N] [--column NAME]
```

| Option | Meaning | Default |
|---|---|---|
| `url` | Wikipedia article URL (any language, desktop or mobile) | required |
| `-o`, `--output` | Image file to write. The extension sets the format: `.png`, `.svg`, `.jpg`, `.pdf` | `output.png` |
| `--table N` | Use the N-th data table on the page (counting from 1) | first table that has a numeric column |
| `--column NAME` | Plot this column (header text, case-insensitive) | first numeric column |

Examples:
```bash
# The challenge page: plots the indoor records (table 1)
node src/index.js "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" -o high_jump.png

# The outdoor records are the second table on the same page
node src/index.js "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" --table 2 -o outdoor.png

# Other pages work too
node src/index.js "https://en.wikipedia.org/wiki/Men%27s_100_metres_world_record_progression" -o 100m.png
```

The exit code is `0` on success, `1` on a problem with the page (not a Wikipedia URL, download failed, no tables, no numeric column, no such table or column, unsupported image format) and `2` on a bad command line. A `error: ...` message explains it.

## 3. Running the tests

```bash
npm test               # unit and BDD tests; offline
npm run test:unit      # unit tests only
npm run test:bdd       # BDD scenarios only
npm run test:network   # also hit the real Wikipedia page (needs internet)
```

`npm test` does not use the network. The challenge page is saved in `test/fixtures/womens_high_jump.html`, so results do not change when the article is edited.

| Layer | Where | What it shows |
|---|---|---|
| **BDD** | `features/plot_wikipedia_table.feature` | User-level behaviour in plain English (Gherkin), run by Cucumber through the real CLI |
| **Unit (TDD)** | `test/unit/*.test.js` | One file per module, driven by real cell shapes found on Wikipedia (Node's built-in test runner) |
| **Smoke** | `test/live.test.js` | The program works against the live site (opt-in) |

## 4. Design

The program is a straight pipeline of small modules. Each module does one job and is tested on its own:

```
URL ─► fetcher ─► tableExtractor ─► columnSelector ─► plotter ─► image file
                                        │
                                        └─ cellParser (cell text → number)
```

| Module (`src/`) | Responsibility |
|---|---|
| `fetcher.js` | Checks that the URL is on `wikipedia.org` (rejecting look-alikes such as `wikipedia.org.evil.com`) and downloads the page with a timeout and an identifying User-Agent |
| `tableExtractor.js` | Selects `<table class="wikitable">` elements (Wikipedia's data tables) and ignores layout tables such as banners and infoboxes. Expands `rowspan`/`colspan`, flattens multi-row headers ("Result Gold") and drops empty rows |
| `cellParser.js` | Turns a human-written cell into a number: `"1.70 m (5 ft 6+3⁄4 in)*[1]"` becomes `1.70` |
| `columnSelector.js` | Decides which column is numeric and which one to plot |
| `plotter.js` | Draws a line graph with Chart.js and saves it |
| `cli.js` | Parses the arguments, connects the steps and turns errors into clear messages and exit codes |

Design choices:
- **Pure functions in the core.** Parsing and selection take plain strings and objects and return values. They do no I/O, so they are fast to test and easy to reason about.
- **The network is injected.** `main(argv, { fetch })` takes the download function as a parameter, so the BDD scenarios replace it with saved pages.
- **Few dependencies.** `cheerio` reads the HTML, `chart.js` draws on a `canvas`, and everything else is built into Node.

## 5. Assumptions

1. **The input is a Wikipedia article.** Other sites are rejected, because the table detection relies on Wikipedia's `wikitable` class.
2. **"A table" means the first data table that has a numeric column**, unless `--table` says otherwise. On the challenge page that is the *Indoor* table; *Outdoor* is `--table 2`.
3. **A cell is numeric only if it is one number with at most a short unit around it**: an optional currency sign, one number, an optional unit of up to 5 letters (`m`, `kg`, `s`, `%`), and an optional marker (`*`, `+`, `†`). Before checking, the program removes footnotes (`[1]`), anything in brackets (usually a unit conversion such as `(4 ft 9 in)`), thousands separators and the Unicode minus sign. Because of this rule, dates like `13 February 1926` and names are **not** treated as numbers.
4. **A column is numeric** when at least **80%** of its non-empty cells are numeric and it has at least 2 values. The tolerance allows for the odd `—`.
5. **Index-like columns are skipped** when choosing automatically: `#`, `No.`, `Rank`, `Pos`, `Position`, `Year`, `Season`. They are numeric, but plotting them only draws a straight line.
6. **The left-most qualifying column wins.** On Wikipedia the main measurement is usually near the left.
7. **The x axis is the row number.** Many tables have no clean x column, but row order is meaningful (on the sample page it is chronological). Cells that cannot be parsed are skipped, not plotted as zero.
8. **Only the first value of a cell is used.** The primary unit is plotted (metres, not feet).

## 6. Limitations and possible next steps

- A header with a footnote, such as `Rank[1]`, is not recognised as index-like, so it may be plotted. Use `--column` to choose another.
- Plot against a chosen x column (for example `--x Date`, with date parsing) instead of the row number.
- Plot several numeric columns, or every table, in one run.
- Compound units (`km/h`), ranges (`10–12`) and numbers written as words are not parsed.
- Tables built by JavaScript or embedded as images are not visible in the HTML.
- Pages behind a disambiguation page are not resolved specially.

## 7. Project layout

```
src/                   application code (one module per pipeline step)
features/              BDD: Gherkin feature file and its step definitions
test/unit/             TDD: unit tests per module
test/fixtures/         saved Wikipedia page used by the tests
docs/sample_output.png sample graph from the challenge URL
```
