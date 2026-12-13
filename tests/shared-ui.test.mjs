import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let server;
let Pagination;
let DropdownMenu;
let youtubeId;
before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  Pagination = (await server.ssrLoadModule("/src/components/ui/pagination.tsx")).default;
  DropdownMenu = (await server.ssrLoadModule("/src/components/ui/dropdown-menu.tsx")).default;
  youtubeId = (await server.ssrLoadModule("/src/lib/youtube.ts")).youtubeId;
});
after(async () => {
  await server?.close();
});

test("pagination exposes the current page and disables boundary buttons", () => {
  const first = renderToStaticMarkup(
    React.createElement(Pagination, { page: 0, pages: 3, onChange() {}, className: "pager" }),
  );
  assert.match(first, /disabled=""[^>]*>[^]*?Prev<\/span><\/button>/);
  assert.match(first, /1 \/ 3/);
  const last = renderToStaticMarkup(
    React.createElement(Pagination, { page: 2, pages: 3, onChange() {}, className: "pager" }),
  );
  assert.match(last, /disabled=""[^>]*>[^]*?Next<\/span><\/button>/);
  assert.equal(
    renderToStaticMarkup(
      React.createElement(Pagination, { page: 0, pages: 1, onChange() {}, className: "pager" }),
    ),
    "",
  );
});

test("filter menu starts closed and exposes its label", () => {
  const markup = renderToStaticMarkup(
    React.createElement(DropdownMenu, { classPrefix: "faq", label: "All tags" }, "Options"),
  );
  assert.match(markup, /aria-expanded="false"/);
  assert.match(markup, /All tags/);
  assert.doesNotMatch(markup, /Options/);
});

test("YouTube URL parsing is shared across news and trailers", () => {
  for (const url of [
    "https://youtu.be/abcdefghijk",
    "https://www.youtube.com/watch?v=abcdefghijk",
    "https://youtube.com/shorts/abcdefghijk",
  ])
    assert.equal(youtubeId(url), "abcdefghijk");
  assert.equal(youtubeId("https://example.com"), undefined);
  assert.equal(youtubeId(undefined), undefined);
});

test("player heads encode names and preserve image attributes", async () => {
  const PlayerHead = (await server.ssrLoadModule("/src/components/ui/player-head.tsx")).default;
  const markup = renderToStaticMarkup(
    React.createElement(PlayerHead, {
      name: "Player Name",
      resolution: 64,
      alt: "",
      className: "avatar",
    }),
  );
  assert.match(markup, /minotar\.net\/helm\/Player%20Name\/64/);
  assert.match(markup, /class="avatar"/);
  assert.match(markup, /alt=""/);
});

test("pixel textures use deterministic noise and weighted palette entries", async () => {
  const { noise, pick } = await server.ssrLoadModule("/src/lib/pixel-texture.ts");
  const pool = [
    { color: "#123456", weight: 3 },
    { color: "#abcdef", weight: 1 },
  ];
  assert.equal(pick(pool, 0), "#123456");
  assert.equal(pick(pool, 0.9), "#abcdef");
  assert.equal(noise(12, 4, 7), noise(12, 4, 7));
  assert.notEqual(noise(12, 4, 7), noise(12, 4, 8));
});

test("checkboxes keep their labels and input state", async () => {
  const Checkbox = (await server.ssrLoadModule("/src/components/ui/checkbox.tsx")).default;
  const markup = renderToStaticMarkup(
    React.createElement(
      Checkbox,
      {
        className: "filter-option",
        checked: true,
        onChange() {},
      },
      "Show archives",
    ),
  );
  assert.match(markup, /<label class="filter-option">/);
  assert.match(markup, /type="checkbox"/);
  assert.match(markup, /checked=""/);
  assert.match(markup, /Show archives<\/label>/);
});

test("button links retain native link and button semantics", async () => {
  const { Button, ButtonLink } = await server.ssrLoadModule("/src/components/ui/button.tsx");
  const button = renderToStaticMarkup(React.createElement(Button, { disabled: true }, "Next"));
  const link = renderToStaticMarkup(React.createElement(ButtonLink, { href: "/game" }, "Game"));
  assert.match(button, /^<button/);
  assert.match(button, /disabled=""/);
  assert.match(link, /^<a /);
  assert.match(link, /href="\/game"/);
  assert.match(link, /class="mc-button"/);
});

test("modal panel supplies dialog semantics and the close control", async () => {
  const { ModalPanel } = await server.ssrLoadModule("/src/components/ui/modal.tsx");
  const markup = renderToStaticMarkup(
    React.createElement(
      ModalPanel,
      {
        onClose() {},
        labelledBy: "release-title",
        closeLabel: "Close release notes",
        panelClassName: "release-panel",
      },
      React.createElement("h2", { id: "release-title" }, "Release"),
    ),
  );
  assert.match(markup, /role="dialog"/);
  assert.match(markup, /aria-modal="true"/);
  assert.match(markup, /aria-labelledby="release-title"/);
  assert.match(markup, /aria-label="Close release notes"/);
  assert.match(markup, /class="modal__panel release-panel"/);
});

test("card activation ignores links and handles keyboard activation", async () => {
  const { activationHandlers } = await server.ssrLoadModule("/src/lib/activation.ts");
  let calls = 0;
  let prevented = 0;
  const event = (key, inLink = false) => ({
    key,
    target: { closest: () => (inLink ? {} : null) },
    preventDefault: () => prevented++,
  });
  const button = activationHandlers(() => calls++);
  button.onClick(event("", true));
  button.onKeyDown(event("Escape"));
  assert.equal(calls, 0);
  button.onKeyDown(event(" "));
  button.onKeyDown(event("Enter"));
  assert.equal(calls, 2);
  assert.equal(prevented, 2);
  const link = activationHandlers(() => calls++, "link");
  link.onKeyDown(event(" "));
  link.onKeyDown(event("Enter"));
  assert.equal(calls, 3);
  assert.equal(prevented, 2);
});

test("asset lookup preserves path matching and missing results", async () => {
  const { findAsset } = await server.ssrLoadModule("/src/lib/assets.ts");
  const assets = {
    "../images/first.png": "/first.png",
    "../images/icons/second.png": "/second.png",
  };
  assert.equal(findAsset(assets, "first.png"), "/first.png");
  assert.equal(findAsset(assets, "icons/second.png"), "/second.png");
  assert.equal(findAsset(assets, "missing.png"), "");
});
