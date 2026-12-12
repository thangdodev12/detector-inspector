"""Decide which column of a table holds the numbers worth plotting."""
from __future__ import annotations

import pandas as pd

from wikiplot.cell_parser import parse_number

# A column counts as numeric when at least this share of its non-empty cells
# parse as numbers. Below 100% so the odd "n/a" or "—" does not disqualify it.
MIN_NUMERIC_RATIO = 0.8
# A graph of fewer points than this says nothing.
MIN_VALUES = 2
# Columns that are numeric but only number the rows; plotting them would just
# draw a straight line. Compared case-insensitively.
INDEX_LIKE_HEADERS = {"#", "no", "no.", "nr", "rank", "pos", "pos.", "position", "year", "season"}


class NoNumericColumnError(ValueError):
    """Raised when no column (or not the requested one) can be plotted."""


def _filled_cells(series: pd.Series) -> list:
    return [c for c in series if not (c is None or (isinstance(c, float) and pd.isna(c)) or str(c).strip() == "")]


def is_numeric_column(series: pd.Series) -> bool:
    filled = _filled_cells(series)
    parsed = [v for v in (parse_number(c) for c in filled) if v is not None]
    return len(parsed) >= MIN_VALUES and len(parsed) / len(filled) >= MIN_NUMERIC_RATIO


def select_numeric_column(df: pd.DataFrame, preferred: str | None = None) -> str:
    """Return the name of the column to plot.

    With ``preferred`` the user's choice wins, as long as it exists and is
    numeric. Otherwise the left-most numeric column that is not an index-like
    column (Rank, Year, ...) is chosen: on Wikipedia the main measurement is
    usually near the left.
    """
    if preferred is not None:
        matches = [c for c in df.columns if str(c).strip().lower() == preferred.strip().lower()]
        if not matches:
            raise NoNumericColumnError(
                f"Column '{preferred}' not found. Available columns: {', '.join(map(str, df.columns))}"
            )
        if not is_numeric_column(df[matches[0]]):
            raise NoNumericColumnError(f"Column '{matches[0]}' is not a numeric column")
        return matches[0]

    for column in df.columns:
        if str(column).strip().lower() in INDEX_LIKE_HEADERS:
            continue
        if is_numeric_column(df[column]):
            return column
    raise NoNumericColumnError("The table has no numeric column to plot")


def numeric_values(df: pd.DataFrame, column: str) -> list[float]:
    """Parsed values of ``column`` in table order, skipping unparseable cells."""
    return [v for v in (parse_number(c) for c in df[column]) if v is not None]
