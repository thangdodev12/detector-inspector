/** Validate the input URL and download the page. */

// Wikipedia's API etiquette asks automated clients to identify themselves.
const USER_AGENT = "wikiplot/0.1 (coding challenge; node-fetch)";
const TIMEOUT_MS = 15_000;

/** The input is not a Wikipedia URL. */
export class InvalidUrlError extends Error {}
/** The page could not be downloaded. */
export class FetchError extends Error {}

export function validateUrl(url) {
  const parsed = URL.parse(url);
  const host = parsed?.hostname ?? "";
  // Accept wikipedia.org and any subdomain (en., de., en.m. ...), but not
  // look-alikes such as wikipedia.org.evil.com.
  if (!["http:", "https:"].includes(parsed?.protocol) || !(host === "wikipedia.org" || host.endsWith(".wikipedia.org"))) {
    throw new InvalidUrlError(`Not a Wikipedia URL: '${url}'`);
  }
}

/** `fetchImpl` is injectable so tests never touch the network. */
export async function fetchHtml(url, { fetchImpl = fetch } = {}) {
  validateUrl(url);
  try {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status !== 200) throw new FetchError(`Could not download ${url}: HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    if (error instanceof FetchError) throw error;
    // fetch() reports the useful detail (DNS, refused, ...) in `cause`.
    throw new FetchError(`Could not download ${url}: ${error.cause?.message ?? error.message}`, { cause: error });
  }
}
