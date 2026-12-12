"""Unit tests for pulling data tables out of Wikipedia HTML."""
from wikiplot.table_extractor import extract_tables, extract_title

SIMPLE_PAGE = """
<html><head><title>Example - Wikipedia</title></head><body>
<h1 id="firstHeading">Example page</h1>
<table class="box-Multiple_issues"><tr><td>Maintenance banner, not data</td></tr></table>
<table class="wikitable sortable">
  <tr><th>Name</th><th>Score</th></tr>
  <tr><td>A</td><td>10</td></tr>
  <tr><td colspan="2"></td></tr>
  <tr><td>B</td><td>20</td></tr>
</table>
</body></html>
"""


def test_only_wikitable_tables_are_extracted():
    tables = extract_tables(SIMPLE_PAGE)
    assert len(tables) == 1
    assert list(tables[0].columns) == ["Name", "Score"]


def test_fully_empty_rows_are_dropped():
    (table,) = extract_tables(SIMPLE_PAGE)
    assert len(table) == 2


def test_multi_row_headers_are_flattened_into_one_name():
    page = """
    <table class="wikitable">
      <tr><th rowspan="2">Year</th><th colspan="2">Result</th></tr>
      <tr><th>Gold</th><th>Silver</th></tr>
      <tr><td>2000</td><td>5</td><td>3</td></tr>
    </table>"""
    (table,) = extract_tables(page)
    assert list(table.columns) == ["Year", "Result Gold", "Result Silver"]


def test_page_without_tables_yields_an_empty_list():
    assert extract_tables("<html><body><p>No tables here</p></body></html>") == []


def test_title_comes_from_the_page_heading():
    assert extract_title(SIMPLE_PAGE) == "Example page"


def test_real_fixture_has_indoor_and_outdoor_tables(womens_high_jump_html):
    tables = extract_tables(womens_high_jump_html)
    assert [len(t) for t in tables] == [39, 57]
    assert all(list(t.columns) == ["Mark", "Athlete", "Date", "Venue"] for t in tables)
