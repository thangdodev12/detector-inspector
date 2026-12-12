"""Unit tests for URL validation and page download (no real network)."""
import pytest

from wikiplot.fetcher import FetchError, InvalidUrlError, fetch_html, validate_url


@pytest.mark.parametrize(
    "url",
    [
        "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression",
        "http://de.wikipedia.org/wiki/Hochsprung",
        "https://en.m.wikipedia.org/wiki/Python",
    ],
)
def test_accepts_wikipedia_article_urls(url):
    validate_url(url)  # does not raise


@pytest.mark.parametrize(
    "url",
    [
        "",
        "not a url",
        "ftp://en.wikipedia.org/wiki/X",
        "https://example.com/wiki/X",
        "https://wikipedia.org.evil.com/wiki/X",  # look-alike host
    ],
)
def test_rejects_non_wikipedia_urls(url):
    with pytest.raises(InvalidUrlError):
        validate_url(url)


class FakeResponse:
    def __init__(self, status_code, text=""):
        self.status_code = status_code
        self.text = text


class FakeSession:
    """Stands in for requests.Session and records what was asked of it."""

    def __init__(self, response=None, error=None):
        self.response, self.error, self.calls = response, error, []

    def get(self, url, **kwargs):
        self.calls.append((url, kwargs))
        if self.error:
            raise self.error
        return self.response


URL = "https://en.wikipedia.org/wiki/X"


def test_returns_page_html_and_identifies_itself():
    session = FakeSession(FakeResponse(200, "<html>ok</html>"))
    assert fetch_html(URL, session=session) == "<html>ok</html>"
    _, kwargs = session.calls[0]
    assert "User-Agent" in kwargs["headers"]  # Wikipedia asks bots to identify
    assert kwargs["timeout"] > 0


def test_http_errors_become_fetch_errors():
    with pytest.raises(FetchError, match="404"):
        fetch_html(URL, session=FakeSession(FakeResponse(404)))


def test_network_errors_become_fetch_errors():
    import requests

    with pytest.raises(FetchError):
        fetch_html(URL, session=FakeSession(error=requests.ConnectionError("down")))


def test_invalid_url_is_rejected_before_any_request():
    session = FakeSession(FakeResponse(200))
    with pytest.raises(InvalidUrlError):
        fetch_html("https://example.com", session=session)
    assert session.calls == []
