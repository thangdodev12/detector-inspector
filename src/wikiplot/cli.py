"""Command line entry point: URL in, image file out.

    python -m wikiplot <wikipedia-url> [--output chart.png] [--table N] [--column NAME]
"""
from __future__ import annotations

import argparse
import sys
from typing import Callable, Sequence

from wikiplot.column_selector import NoNumericColumnError, numeric_values, select_numeric_column
from wikiplot.fetcher import FetchError, InvalidUrlError, fetch_html
from wikiplot.plotter import plot_values
from wikiplot.table_extractor import extract_tables, extract_title


class PlotError(Exception):
    """A user-facing problem with the page or the options."""


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="wikiplot",
        description="Plot a numeric column of a Wikipedia table and save it as an image.",
    )
    parser.add_argument("url", help="Wikipedia article URL")
    parser.add_argument("-o", "--output", default="output.png", help="image file to write (default: output.png)")
    parser.add_argument("--table", type=int, help="1-based table number (default: first table with a numeric column)")
    parser.add_argument("--column", help="column header to plot (default: first numeric column)")
    return parser


def run(page_html: str, output: str, table: int | None = None, column: str | None = None) -> str:
    """Pick a table and column from the page, plot it, and return a summary."""
    tables = extract_tables(page_html)
    if not tables:
        raise PlotError("No tables found on the page")

    if table is not None:
        if not 1 <= table <= len(tables):
            raise PlotError(f"There is no table {table}: the page has {len(tables)} table(s)")
        candidates = [(table, tables[table - 1])]
    else:
        candidates = list(enumerate(tables, start=1))

    # Without --table, try each table in order and use the first that works.
    last_error: NoNumericColumnError | None = None
    for number, df in candidates:
        try:
            chosen = select_numeric_column(df, preferred=column)
        except NoNumericColumnError as exc:
            last_error = exc
            continue
        values = numeric_values(df, chosen)
        title = f"{extract_title(page_html)} (table {number})"
        path = plot_values(values, output, title=title, ylabel=str(chosen))
        return f"Plotted {len(values)} values from column '{chosen}' of table {number} -> {path}"

    if table is None and column is None:
        raise PlotError("No table on the page has a numeric column")
    raise PlotError(str(last_error))


def main(argv: Sequence[str] | None = None, fetch: Callable[[str], str] = fetch_html) -> int:
    """Run the program and return a process exit code (0 = success).

    ``fetch`` is injectable so tests can serve saved pages instead of the web.
    """
    args = build_parser().parse_args(argv)
    try:
        page_html = fetch(args.url)
        print(run(page_html, args.output, table=args.table, column=args.column))
        return 0
    except (InvalidUrlError, FetchError, PlotError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 1
