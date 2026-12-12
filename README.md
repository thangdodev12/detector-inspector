# wikiplot: graph a Wikipedia table

`wikiplot` takes a Wikipedia URL, finds a table on the page, picks a numeric column, plots its values and saves the graph as an image file.

```
python -m wikiplot "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
Plotted 39 values from column 'Mark' of table 1 -> output.png
```

![Sample output](docs/sample_output.png)

---

## 1. Quick start

You need **Python 3.10 or newer** ([python.org/downloads](https://www.python.org/downloads/)). Check it with `python --version`.

All commands below are run from this folder.

**Windows (PowerShell)**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install -e .
```

**macOS / Linux**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install -e .
```

`venv` creates an isolated Python environment in `.venv`, so nothing is installed system-wide. `pip install -e .` makes the `wikiplot` package (in `src/`) importable and adds a `wikiplot` command.

## 2. Running the program

```bash
python -m wikiplot <wikipedia-url> [--output FILE] [--table N] [--column NAME]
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
python -m wikiplot "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" -o high_jump.png

# The outdoor records are the second table on the same page
python -m wikiplot "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" --table 2 -o outdoor.png

# Other pages work too
python -m wikiplot "https://en.wikipedia.org/wiki/Men%27s_100_metres_world_record_progression" -o 100m.png
```

The exit code is `0` on success and `1` on a problem the user can fix. In that case a one-line `error: ...` message explains it: not a Wikipedia URL, download failed, no tables, no numeric column, or no such table or column.

## 3. Running the tests

```bash
pytest            # unit and BDD tests; offline, about 3 seconds
pytest -v         # list every test and scenario by name
pytest -m network # also hit the real Wikipedia page (needs internet)
```

The tests do not use the network. The challenge page is saved in `tests/fixtures/womens_high_jump.html`, so results do not change when the article is edited.

| Layer | Where | What it shows |
|---|---|---|
| **BDD** | `tests/features/plot_wikipedia_table.feature` | User-level behaviour in plain English (Gherkin), run by `pytest-bdd` through the real CLI |
| **Unit (TDD)** | `tests/unit/test_*.py` | One file per module, driven by real cell shapes found on Wikipedia |
| **Smoke** | `tests/test_live_wikipedia.py` | The program works against the live site (opt-in) |

## 4. Design

The program is a straight pipeline of small modules. Each module does one job and is tested on its own:

```
URL ─► fetcher ─► table_extractor ─► column_selector ─► plotter ─► image file
                                        │
                                        └─ cell_parser (cell text → number)
```

| Module | Responsibility |
|---|---|
| `fetcher.py` | Checks that the URL is on `wikipedia.org` (rejecting look-alikes such as `wikipedia.org.evil.com`) and downloads the page with a timeout and an identifying User-Agent |
| `table_extractor.py` | Selects `<table class="wikitable">` elements (Wikipedia's data tables) and ignores layout tables such as banners and infoboxes. `pandas.read_html` loads them and expands `rowspan`/`colspan`. Multi-row headers are flattened ("Result Gold") and empty rows dropped |
| `cell_parser.py` | Turns a human-written cell into a number: `"1.70 m (5 ft 6+3⁄4 in)*[1]"` becomes `1.70` |
| `column_selector.py` | Decides which column is numeric and which one to plot |
| `plotter.py` | Draws a line graph with matplotlib and saves it |
| `cli.py` | Parses the arguments, connects the steps and turns errors into clear messages and exit codes |

Design choices:
- **Pure functions in the core.** Parsing and selection take strings or DataFrames and return values. They do no I/O, so they are fast to test and easy to reason about.
- **The network is injected.** `cli.main(argv, fetch=...)` takes the download function as a parameter, so the BDD scenarios replace it with saved pages.
- **Well-known libraries.** pandas already handles the hard HTML-table cases (spans). Writing my own parser would have taken longer and been more fragile.

## 5. Assumptions

1. **The input is a Wikipedia article.** Other sites are rejected, because the table detection relies on Wikipedia's `wikitable` class.
2. **"A table" means the first data table that has a numeric column**, unless `--table` says otherwise. On the challenge page that is the *Indoor* table; *Outdoor* is `--table 2`.
3. **A cell is numeric only if it is one number with at most a short unit around it**: an optional currency sign, one number, an optional unit of up to 5 letters (`m`, `kg`, `s`, `%`), and an optional marker (`*`, `+`, `†`). Before checking, the program removes footnotes (`[1]`), anything in brackets (usually a unit conversion such as `(4 ft 9 in)`), thousands separators and the Unicode minus sign. Because of this rule, dates like `13 February 1926` and names are **not** treated as numbers.
4. **A column is numeric** when at least **80%** of its non-empty cells are numeric and it has at least 2 values. The tolerance allows for the odd `n/a` or `—`.
5. **Index-like columns are skipped** when choosing automatically: `#`, `No.`, `Rank`, `Pos`, `Position`, `Year`, `Season`. They are numeric, but plotting them only draws a straight line.
6. **The left-most qualifying column wins.** On Wikipedia the main measurement is usually near the left.
7. **The x axis is the row number.** Many tables have no clean x column, but row order is meaningful (on the sample page it is chronological). Cells that cannot be parsed are skipped, not plotted as zero.
8. **Only the first value of a cell is used.** The primary unit is plotted (metres, not feet).

## 6. Limitations and possible next steps

- Plot against a chosen x column (for example `--x Date`, with date parsing) instead of the row number.
- Plot several numeric columns, or every table, in one run.
- Compound units (`km/h`), ranges (`10–12`) and numbers written as words are not parsed.
- Tables built by JavaScript or embedded as images are not visible in the HTML.
- Pages behind a redirect or disambiguation page are not resolved specially.

## 7. Project layout

```
src/wikiplot/          application code (one module per pipeline step)
tests/features/        BDD: Gherkin feature file and its step definitions
tests/unit/            TDD: unit tests per module
tests/fixtures/        saved Wikipedia page used by the tests
docs/sample_output.png sample graph from the challenge URL
```
