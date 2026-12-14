import assert from "node:assert/strict";
import { test } from "node:test";
import { FetchError, InvalidUrlError, fetchHtml, validateUrl } from "../../src/fetcher.js";

const URL_X = "https://en.wikipedia.org/wiki/X";

for (const url of [
  "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression",
  "http://de.wikipedia.org/wiki/Hochsprung",
  "https://en.m.wikipedia.org/wiki/Python",
]) {
  test(`accepts ${url}`, () => validateUrl(url));
}

for (const url of [
  "",
  "not a url",
  "ftp://en.wikipedia.org/wiki/X",
  "https://example.com/wiki/X",
  "https://wikipedia.org.evil.com/wiki/X", // look-alike host
]) {
  test(`rejects '${url}'`, () => assert.throws(() => validateUrl(url), InvalidUrlError));
}

// Stands in for fetch() and records what was asked of it.
function fakeFetch({ status = 200, body = "", error } = {}) {
  const fetchImpl = async (url, options) => {
    fetchImpl.calls.push({ url, options });
    if (error) throw error;
    return { status, text: async () => body };
  };
  fetchImpl.calls = [];
  return fetchImpl;
}

test("returns page HTML and identifies itself", async () => {
  const fetchImpl = fakeFetch({ body: "<html>ok</html>" });
  assert.equal(await fetchHtml(URL_X, { fetchImpl }), "<html>ok</html>");
  const [{ options }] = fetchImpl.calls;
  assert.ok(options.headers["User-Agent"]); // Wikipedia asks bots to identify
  assert.ok(options.signal); // the request can time out
});

test("turns HTTP errors into FetchError", async () => {
  await assert.rejects(fetchHtml(URL_X, { fetchImpl: fakeFetch({ status: 404 }) }), /404/);
});

test("turns network errors into FetchError", async () => {
  const fetchImpl = fakeFetch({ error: new TypeError("fetch failed") });
  await assert.rejects(fetchHtml(URL_X, { fetchImpl }), FetchError);
});

test("rejects an invalid URL before any request", async () => {
  const fetchImpl = fakeFetch();
  await assert.rejects(fetchHtml("https://example.com", { fetchImpl }), InvalidUrlError);
  assert.equal(fetchImpl.calls.length, 0);
});
