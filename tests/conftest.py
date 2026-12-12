"""Shared fixtures.

Tests never touch the network by default: the real Wikipedia page is stored in
tests/fixtures so results are repeatable even if the article is edited.
"""
from pathlib import Path

import pytest

FIXTURES = Path(__file__).parent / "fixtures"


def load_fixture(name: str) -> str:
    return (FIXTURES / name).read_text(encoding="utf-8")


@pytest.fixture
def womens_high_jump_html() -> str:
    return load_fixture("womens_high_jump.html")
