import { test } from "node:test";
import assert from "node:assert/strict";
import { setMeta } from "../scripts/social-meta.mjs";

test("metadata can be updated when attributes span multiple lines", () => {
  const html = '<meta\n  property="og:description"\n  content="old"\n/>';
  assert.match(setMeta(html, "og:description", "new"), /content="new"/);
  assert.match(
    setMeta('<meta name="description" content="old">', "description", "new", "name"),
    /content="new"/,
  );
});
