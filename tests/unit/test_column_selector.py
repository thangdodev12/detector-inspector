"""Unit tests for choosing which column of a table to plot."""
import pandas as pd
import pytest

from wikiplot.column_selector import (
    NoNumericColumnError,
    numeric_values,
    select_numeric_column,
)


def test_picks_the_measurement_column_over_text_and_dates():
    df = pd.DataFrame(
        {
            "Mark": ["1.46 m (4 ft 9 in)", "1.485 m", "1.524 m"],
            "Athlete": ["A (USA)", "B (USA)", "C (GBR)"],
            "Date": ["20 May 1922", "26 May 1923", "11 July 1925"],
        }
    )
    assert select_numeric_column(df) == "Mark"


def test_skips_index_like_columns_such_as_rank():
    df = pd.DataFrame(
        {"Rank": [1, 2, 3], "Country": ["X", "Y", "Z"], "Population": ["1,000", "900", "800"]}
    )
    assert select_numeric_column(df) == "Population"


def test_tolerates_a_few_unparseable_cells():
    # One "n/a" in five filled cells is still a numeric column (80% threshold).
    df = pd.DataFrame({"Value": ["1", "2", "n/a", "4", "5"]})
    assert select_numeric_column(df) == "Value"


def test_rejects_a_column_that_is_mostly_text():
    df = pd.DataFrame({"Mixed": ["1", "x", "y", "z"]})
    with pytest.raises(NoNumericColumnError):
        select_numeric_column(df)


def test_empty_cells_do_not_count_against_a_column():
    df = pd.DataFrame({"Value": [None, "1", "2", None, "3"]})
    assert select_numeric_column(df) == "Value"


def test_needs_at_least_two_values_to_plot():
    df = pd.DataFrame({"Value": ["1", None, None]})
    with pytest.raises(NoNumericColumnError):
        select_numeric_column(df)


def test_an_explicitly_requested_column_is_used_case_insensitively():
    df = pd.DataFrame({"Height": ["1", "2"], "Weight": ["3", "4"]})
    assert select_numeric_column(df, preferred="weight") == "Weight"


def test_an_explicitly_requested_column_must_exist_and_be_numeric():
    df = pd.DataFrame({"Name": ["a", "b"], "Value": ["1", "2"]})
    with pytest.raises(NoNumericColumnError, match="Missing"):
        select_numeric_column(df, preferred="Missing")
    with pytest.raises(NoNumericColumnError, match="Name"):
        select_numeric_column(df, preferred="Name")


def test_numeric_values_drops_cells_that_cannot_be_parsed():
    df = pd.DataFrame({"Value": ["1.5 m", None, "n/a", "2.5 m"]})
    assert numeric_values(df, "Value") == [1.5, 2.5]
