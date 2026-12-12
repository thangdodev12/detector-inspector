"""Turn a single raw table cell into a number, or ``None`` if it is not one.

Wikipedia cells are written for humans, e.g. ``"1.46 m (4 ft 9+1/4 in)[1]"``.
We treat a cell as numeric only when, after removing decorations, it is a
single number with at most a short unit around it. That rule is deliberately
strict: a date such as ``"13 February 1926"`` contains numbers but is not a
measurement, and letting it through would make text columns look numeric.
"""
from __future__ import annotations

import math
import re

# "[1]", "[a]", "[citation needed]"
_FOOTNOTE = re.compile(r"\[[^\]]*\]")
# Anything in brackets is treated as a secondary representation
# (unit conversion, note) of the primary value.
_PARENTHESISED = re.compile(r"\([^)]*\)")
# Digits grouped by thousands: "12,345,678"
_THOUSANDS = re.compile(r"(?<=\d),(?=\d{3}\b)")
# Optional currency prefix, one number, optional short unit, optional marker
# such as "*" or "+" that Wikipedia uses to flag a row.
_NUMBER_WITH_UNIT = re.compile(
    r"""^
    [$€£¥]?\s*
    (?P<number>-?\d+(?:\.\d+)?)
    \s*
    (?:[A-Za-z%°]{1,5}\.?)?   # short unit: m, kg, s, %, °C ...
    \s*[*+†‡#]*
    $""",
    re.VERBOSE,
)


def parse_number(cell: object) -> float | None:
    """Return the primary numeric value of ``cell`` or ``None``."""
    if cell is None:
        return None
    if isinstance(cell, (int, float)):
        # pandas already converted it; NaN is how pandas marks an empty cell.
        return None if isinstance(cell, float) and math.isnan(cell) else float(cell)

    text = str(cell)
    text = _FOOTNOTE.sub("", text)
    text = _PARENTHESISED.sub("", text)
    text = text.replace("−", "-")  # Unicode minus sign
    text = _THOUSANDS.sub("", text)
    text = text.replace("\xa0", " ").strip()

    match = _NUMBER_WITH_UNIT.match(text)
    return float(match.group("number")) if match else None
