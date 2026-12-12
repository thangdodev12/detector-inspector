"""Unit tests for turning a raw Wikipedia cell into a number.

Wikipedia cells rarely contain a bare number: they carry units, footnote
markers, unit conversions in brackets and annotation symbols. Each case below
is a real-world shape we have seen on Wikipedia pages.
"""
import math

import pytest

from wikiplot.cell_parser import parse_number


@pytest.mark.parametrize(
    "raw, expected",
    [
        ("42", 42.0),
        ("3.14", 3.14),
        ("-7.5", -7.5),
        ("−7.5", -7.5),  # Unicode minus sign, used by Wikipedia
        ("1.46 m", 1.46),  # unit suffix
        ("1.46 m (4 ft 9+1⁄4 in)", 1.46),  # conversion in brackets is ignored
        ("1.70 m (5 ft 6+3⁄4 in)*", 1.70),  # annotation symbol
        ("2.10[4]", 2.10),  # footnote marker
        ("12,345,678", 12345678.0),  # thousands separators
        ("$1,200", 1200.0),  # currency prefix
        ("45%", 45.0),
        ("  9.58 s  ", 9.58),  # surrounding whitespace
    ],
)
def test_parses_numeric_cells(raw, expected):
    assert parse_number(raw) == pytest.approx(expected)


@pytest.mark.parametrize(
    "raw",
    [
        "",
        "   ",
        None,
        float("nan"),  # pandas uses NaN for empty cells
        "Mildred Wiley (USA)",  # text
        "13 February 1926",  # a date is not a measurement
        "Englewood, New Jersey[1][3]",
        "1.2.3",  # version-like strings
        "—",  # dash used for "no value"
    ],
)
def test_returns_none_for_non_numeric_cells(raw):
    assert parse_number(raw) is None


def test_accepts_numbers_that_are_already_numeric():
    # pandas may already have converted a clean column to numbers.
    assert parse_number(5) == 5.0
    assert parse_number(2.5) == 2.5
    assert not math.isnan(parse_number(0))
