// Smoke test against the real Wikipedia. Run with: npm run test:network
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { main } from "../js/src/cli.js";

const URL_LIVE = "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression";

test("plots the live challenge page", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "wikiplot-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, "live.png");
  const printed = [];
  assert.equal(await main([URL_LIVE, "--output", out], { stdout: (line) => printed.push(line) }), 0);
  assert.match(printed.join("\n"), /column 'Mark'/);
  assert.ok(statSync(out).size > 0);
});
