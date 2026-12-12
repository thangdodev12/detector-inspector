"""Validate the input URL and download the page."""
from __future__ import annotations

from urllib.parse import urlparse

import requests

# Wikipedia's API etiquette asks automated clients to identify themselves.
USER_AGENT = "wikiplot/0.1 (coding challenge; python-requests)"
TIMEOUT_SECONDS = 15


class InvalidUrlError(ValueError):
    """The input is not a Wikipedia URL."""


class FetchError(RuntimeError):
    """The page could not be downloaded."""


def validate_url(url: str) -> None:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    # Accept wikipedia.org and any subdomain (en., de., en.m. ...), but not
    # look-alikes such as wikipedia.org.evil.com.
    if parsed.scheme not in ("http", "https") or not (
        host == "wikipedia.org" or host.endswith(".wikipedia.org")
    ):
        raise InvalidUrlError(f"Not a Wikipedia URL: '{url}'")


def fetch_html(url: str, session: requests.Session | None = None) -> str:
    validate_url(url)
    session = session or requests.Session()
    try:
        response = session.get(url, headers={"User-Agent": USER_AGENT}, timeout=TIMEOUT_SECONDS)
    except requests.RequestException as exc:
        raise FetchError(f"Could not download {url}: {exc}") from exc
    if response.status_code != 200:
        raise FetchError(f"Could not download {url}: HTTP {response.status_code}")
    return response.text
