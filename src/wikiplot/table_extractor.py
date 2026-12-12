"""Find the data tables in a Wikipedia page and load them as DataFrames."""
from __future__ import annotations

from io import StringIO

import pandas as pd
from lxml import html as lxml_html

# Wikipedia marks data tables with the "wikitable" class. Other <table>s on a
# page are layout: maintenance banners, infoboxes, navigation boxes.
_WIKITABLE_XPATH = "//table[contains(concat(' ', normalize-space(@class), ' '), ' wikitable ')]"


def extract_tables(page_html: str) -> list[pd.DataFrame]:
    """Return every wikitable on the page, in page order.

    pandas.read_html does the heavy lifting, including expanding rowspan and
    colspan, which Wikipedia uses for repeated athletes or grouped headers.
    """
    document = lxml_html.fromstring(page_html) if page_html.strip() else None
    if document is None:
        return []

    tables = []
    for element in document.xpath(_WIKITABLE_XPATH):
        markup = lxml_html.tostring(element, encoding="unicode")
        (df,) = pd.read_html(StringIO(markup), flavor="lxml")
        df.columns = _flatten_columns(df.columns)
        tables.append(df.dropna(how="all").reset_index(drop=True))
    return tables


def _flatten_columns(columns: pd.Index) -> list[str]:
    """Join multi-row headers ("Result" over "Gold") into "Result Gold"."""
    if not isinstance(columns, pd.MultiIndex):
        return [str(c) for c in columns]
    flattened = []
    for levels in columns:
        parts: list[str] = []
        for level in map(str, levels):
            # rowspan headers repeat the same text on every level
            if level not in parts and not level.startswith("Unnamed:"):
                parts.append(level)
        flattened.append(" ".join(parts))
    return flattened


def extract_title(page_html: str) -> str:
    """The article title, used to label the graph."""
    document = lxml_html.fromstring(page_html)
    heading = document.xpath("string(//h1[@id='firstHeading'])").strip()
    if heading:
        return heading
    title = document.xpath("string(//title)").strip()
    return title.removesuffix(" - Wikipedia") or "Wikipedia table"
