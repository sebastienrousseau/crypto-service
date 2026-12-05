// SPDX-License-Identifier: Apache-2.0 OR MIT
// SPDX-FileCopyrightText: 2026 Sebastien Rousseau

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import {
  detachFilterStyle,
  externalizeInline,
  isNotFound,
  prepareForWorkers,
  publishNotFound,
  pruneFeeds,
} from "../lib/workers-site.mjs";

/** A temporary site holding `files` ({ path: text }). */
function site(files) {
  const root = mkdtempSync(join(tmpdir(), "workers-site-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const read = (root, path) => readFileSync(join(root, path), "utf8");
const HOME = "https://docs.example/";
const GONE = "https://docs.example/404/";
const NOT_FOUND_PAGE =
  '<head><meta name="robots" content="max-snippet:-1"></head><body>gone</body>';
const THEME = 'document.body.dataset.theme = "os"';

describe("isNotFound", () => {
  it("matches the 404 page with or without the trailing slash", () => {
    assert.equal(isNotFound(GONE), true);
    assert.equal(isNotFound("https://docs.example/404"), true);
    assert.equal(isNotFound(HOME), false);
    assert.equal(isNotFound("https://docs.example/x404/"), false);
  });
});

describe("publishNotFound", () => {
  it("publishes 404/index.html as a noindex 404.html", () => {
    const root = site({ "404/index.html": NOT_FOUND_PAGE });
    publishNotFound(root);
    assert.equal(
      read(root, "404.html"),
      '<head><meta name="robots" content="noindex, follow"></head><body>gone</body>',
    );
    assert.equal(existsSync(join(root, "404")), false);
  });
  it("fails when ssg rendered no 404 page", () => {
    assert.throws(
      () => publishNotFound(site({})),
      /404\/index\.html is missing/,
    );
  });
  it("fails unless the page has exactly one robots meta", () => {
    const none = site({ "404/index.html": "<head></head>" });
    assert.throws(() => publishNotFound(none), /found 0/);
    const two = site({
      "404/index.html": `${NOT_FOUND_PAGE}${NOT_FOUND_PAGE}`,
    });
    assert.throws(() => publishNotFound(two), /found 2/);
  });
});

describe("pruneFeeds", () => {
  it("drops the 404 page from every feed and the news sitemap", () => {
    const root = site({
      "rss.xml": `<rss><item><link>${GONE}</link></item>\n<item><link>${HOME}</link></item><item><title>no link</title></item></rss>`,
      "atom.xml": `<feed><entry><link href="${GONE}"/></entry><entry><link href="${HOME}"/></entry></feed>`,
      "news-sitemap.xml": `<urlset><url><loc>${GONE}</loc></url><url><loc>${HOME}</loc></url></urlset>`,
      "feed.json": JSON.stringify({
        title: "t",
        items: [{ url: GONE }, { url: HOME }, { id: "no url" }],
      }),
    });
    pruneFeeds(root);
    assert.equal(
      read(root, "rss.xml"),
      `<rss>\n<item><link>${HOME}</link></item><item><title>no link</title></item></rss>`,
    );
    assert.equal(
      read(root, "atom.xml"),
      `<feed><entry><link href="${HOME}"/></entry></feed>`,
    );
    assert.equal(
      read(root, "news-sitemap.xml"),
      `<urlset><url><loc>${HOME}</loc></url></urlset>`,
    );
    assert.deepEqual(JSON.parse(read(root, "feed.json")), {
      title: "t",
      items: [{ url: HOME }, { id: "no url" }],
    });
  });
  it("leaves a site without feeds alone and tolerates a feed without items", () => {
    pruneFeeds(site({}));
    const root = site({ "feed.json": "{}" });
    pruneFeeds(root);
    assert.deepEqual(JSON.parse(read(root, "feed.json")), { items: [] });
  });
});

describe("externalizeInline", () => {
  it("moves inline scripts to hashed files and alignments to classes", () => {
    const page = `<head><title>p</title></head><body><script>${THEME}</script><table><tr><th style="text-align:left">a</th><td style="text-align:center">b</td><td style="text-align:right">c</td></tr></table></body>`;
    const root = site({
      "a/index.html": page,
      "b/deep/page.html": `<head></head><body><SCRIPT >${THEME}</script >\n<script src="/x.js"></script></body>`,
      "plain.html":
        '<head></head><body><script type="application/ld+json">{}</script></body>',
      "notes.txt": `<script>${THEME}</script>`,
      "d/empty.html": "<p></p><p>x</p>",
      "c/badges.html": `<p align="center"><img src="https://cloudcdn.pro/crypto-service/v1/logos/crypto-cli.svg" alt="logo" /></p>
<p align="center">
  <a href="https://ci"><img src="https://img.shields.io/github/ci.svg" alt="Build" /></a>
  <IMG SRC='https://img.shields.io/badge/x.svg'>
</p><p>kept <a href="/x">link</a></p>`,
    });
    assert.equal(externalizeInline(root), 3);
    assert.equal(
      read(root, "c/badges.html"),
      `<p align="center"><img src="https://cloudcdn.pro/crypto-service/v1/logos/crypto-cli.svg" alt="logo" /></p>
<p>kept <a href="/x">link</a></p>`,
    );

    const scripts = readdirSync(join(root, "assets")).filter((f) =>
      f.endsWith(".js"),
    );
    assert.equal(scripts.length, 1);
    assert.match(scripts[0], /^inline-[0-9a-f]{16}\.js$/);
    assert.equal(read(root, `assets/${scripts[0]}`), `${THEME}\n`);
    assert.equal(
      read(root, "a/index.html"),
      `<head><title>p</title><link rel="stylesheet" href="/assets/csp-align.css"></head><body><script src="/assets/${scripts[0]}"></script><table><tr><th class="csp-align-left">a</th><td class="csp-align-center">b</td><td class="csp-align-right">c</td></tr></table></body>`,
    );
    assert.equal(
      read(root, "b/deep/page.html"),
      `<head></head><body><script src="/assets/${scripts[0]}"></script>\n<script src="/x.js"></script></body>`,
    );
    assert.match(
      read(root, "assets/csp-align.css"),
      /\.csp-align-right\{text-align:right\}/,
    );
    assert.equal(read(root, "notes.txt"), `<script>${THEME}</script>`);
    assert.equal(read(root, "d/empty.html"), "<p></p><p>x</p>");
  });
  it("fails, naming the page, when inline code the policy blocks is left", () => {
    for (const html of [
      '<p style="color:red">x</p>',
      "<P STYLE = 'color:red'>x</P>",
      "<style>p{}</style>",
      "<STYLE media=all>p{}</STYLE>",
      '<button onclick="go()">x</button>',
      "<a href=x OnMouseOver = go()>x</a>",
      '<script type="module">go()</script>',
      '<img src="https://raw.githubusercontent.com/o/r/main/logo.svg">',
      "<IMG alt=x SRC=//evil.example/x.png>",
      '<img src="http://cloudcdn.pro/x.svg">',
    ]) {
      const root = site({
        "bad.html": html,
        "good.html":
          '<p>style = "plain text" and onload = "prose" stay</p><img src="/media/a.svg"><img src="data:image/png;base64,AA=="><img src="https://cloudcdn.pro/a.svg"><script type="application/ld+json">{}</script><script defer src="/a.js"></script>',
      });
      assert.throws(() => externalizeInline(root), /left in: bad\.html$/);
    }
  });
});

const TYPEDOC_MAIN =
  'var be=document.head.appendChild(document.createElement("style"));be.dataset.for="filters";';

describe("detachFilterStyle", () => {
  it("creates TypeDoc's filter <style> without attaching it", () => {
    const root = site({
      "assets/main.js": TYPEDOC_MAIN,
      "packages/a/assets/main.js": TYPEDOC_MAIN,
      "js/main.js": "portal code",
    });
    assert.equal(detachFilterStyle(root), 2);
    const detached =
      'var be=document.createElement("style");be.dataset.for="filters";';
    assert.equal(read(root, "assets/main.js"), detached);
    assert.equal(read(root, "packages/a/assets/main.js"), detached);
    assert.equal(read(root, "js/main.js"), "portal code");
  });
  it("fails when a TypeDoc main.js no longer has the call", () => {
    const root = site({ "packages/a/assets/main.js": "moved" });
    assert.throws(
      () => detachFilterStyle(root),
      /packages\/a\/assets\/main\.js no longer attaches/,
    );
  });
});

describe("prepareForWorkers", () => {
  it("publishes the 404 page, prunes feeds, externalizes and ignores caches", () => {
    const root = site({
      "404/index.html": NOT_FOUND_PAGE,
      CNAME: "",
      "feed.json": JSON.stringify({ items: [{ url: GONE }] }),
      "docs/index.html": `<head></head><body><script>${THEME}</script></body>`,
      "docs/assets/main.js": TYPEDOC_MAIN,
    });
    assert.equal(prepareForWorkers(root), 1);
    assert.ok(existsSync(join(root, "404.html")));
    assert.equal(existsSync(join(root, "CNAME")), false);
    assert.doesNotMatch(read(root, "docs/assets/main.js"), /appendChild/);
    assert.deepEqual(JSON.parse(read(root, "feed.json")).items, []);
    assert.equal(
      read(root, ".assetsignore"),
      ".meta\n.ssg\n.ssg-cache\n.ssg-plugin-cache.json\n",
    );
  });
});
