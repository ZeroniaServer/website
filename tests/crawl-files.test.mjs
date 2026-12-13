import { test } from "node:test";
import assert from "node:assert/strict";
import { crawlContent } from "../scripts/crawl-content.mjs";

test("crawl links use the released group regardless of navigation order", () => {
  const { sitemap, llms } = crawlContent({
    dropdown: [
      { header: "Coming Soon", items: [{ route: "/future", name: "Future" }] },
      { header: "Released", items: [{ route: "/game", name: "Game" }] },
    ],
  });
  assert.match(llms, /\[Game\]\(https:\/\/zeronia.org\/game\)/);
  assert.doesNotMatch(llms, /\[Future\]/);
  assert.match(sitemap, /https:\/\/zeronia.org\/future/);
});
