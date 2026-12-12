"""Step definitions for plot_wikipedia_table.feature.

The CLI is driven exactly as a user would call it, except that the network is
replaced by a dictionary of saved pages so the scenarios run offline.
"""
import shlex

import pytest
from pytest_bdd import given, parsers, scenarios, then, when

from tests.conftest import load_fixture
from wikiplot import cli
from wikiplot.fetcher import validate_url

scenarios("plot_wikipedia_table.feature")


@pytest.fixture
def pages():
    """URL -> HTML served by the fake fetcher."""
    return {}


@pytest.fixture
def run_result():
    return {}


@given(parsers.parse('the Wikipedia page "{url}" contains the saved article "{fixture}"'))
def saved_article(pages, url, fixture):
    pages[url] = load_fixture(fixture)


@given(parsers.parse('the Wikipedia page "{url}" contains "{html}"'))
def inline_page(pages, url, html):
    pages[url] = html


def _run(pages, run_result, tmp_path, capsys, url, output, options=""):
    def fake_fetch(u):
        validate_url(u)  # keep the real validation so bad URLs still fail
        return pages[u]

    argv = [url, "--output", str(tmp_path / output), *shlex.split(options)]
    run_result["exit_code"] = cli.main(argv, fetch=fake_fetch)
    captured = capsys.readouterr()
    run_result["stdout"], run_result["stderr"] = captured.out, captured.err


@when(parsers.parse('I run wikiplot for "{url}" saving to "{output}" with options "{options}"'))
def run_with_options(pages, run_result, tmp_path, capsys, url, output, options):
    _run(pages, run_result, tmp_path, capsys, url, output, options)


@when(parsers.re(r'I run wikiplot for "(?P<url>[^"]+)" saving to "(?P<output>[^"]+)"$'))
def run_default(pages, run_result, tmp_path, capsys, url, output):
    _run(pages, run_result, tmp_path, capsys, url, output)


@then("the program succeeds")
def succeeds(run_result):
    assert run_result["exit_code"] == 0, run_result["stderr"]


@then(parsers.parse('the program fails with a message containing "{text}"'))
def fails_with(run_result, text):
    assert run_result["exit_code"] != 0
    assert text in run_result["stderr"]


@then(parsers.parse('"{name}" is a PNG image'))
def is_png(tmp_path, name):
    assert (tmp_path / name).read_bytes().startswith(b"\x89PNG")


@then(parsers.parse('no file "{name}" is created'))
def no_file(tmp_path, name):
    assert not (tmp_path / name).exists()


@then(parsers.parse('the output reports {count:d} values from column "{column}" of table {table:d}'))
def reports(run_result, count, column, table):
    assert f"{count} values" in run_result["stdout"]
    assert f"column '{column}'" in run_result["stdout"]
    assert f"table {table}" in run_result["stdout"]
