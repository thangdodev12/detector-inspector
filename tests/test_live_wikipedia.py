"""Smoke test against the real Wikipedia. Skipped by default; run with:  pytest -m network"""
import pytest

from wikiplot import cli

URL = "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"


@pytest.mark.network
def test_plots_the_live_challenge_page(tmp_path, capsys):
    assert cli.main([URL, "--output", str(tmp_path / "live.png")]) == 0
    assert "column 'Mark'" in capsys.readouterr().out
    assert (tmp_path / "live.png").stat().st_size > 0
