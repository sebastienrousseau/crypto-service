// SPDX-License-Identifier: Apache-2.0 OR MIT
// SPDX-FileCopyrightText: 2026 Sebastien Rousseau
/**
 * @fileoverview Prepare the assembled _site for Cloudflare Workers static
 * assets (docs-site/wrangler.jsonc), which serve docs.crypto-service.co.
 *
 * - The 404 page ssg renders at 404/index.html is published only as the
 *   root 404.html, marked noindex: Workers serves it for any missing path
 *   (not_found_handling: 404-page), and the Worker gives /404 and /404/ a
 *   404 status too, so no URL serves it as a 200 page that search engines
 *   report as a soft 404. Its items leave the feeds and the news sitemap.
 * - The zone sends `script-src 'self'; style-src 'self'` on every
 *   response, which blocks TypeDoc's inline theme script and the inline
 *   alignment styles of its markdown tables. Each inline script moves to a
 *   file named by its hash and each alignment to a class, and the build
 *   fails if anything inline is left that the policy would block.
 *   TypeDoc's main.js also attaches an empty <style> for its visibility
 *   filters, which Chrome reports under the same policy; the filters are
 *   off (visibilityFilters in each typedoc.json), so the element is created
 *   but never attached.
 * - The zone's img-src allows only the site and https://cloudcdn.pro, where
 *   the package logos live. The README badges (live shields.io images) are
 *   dropped from the pages, and the build fails on any other remote image.
 * - .assetsignore keeps ssg's caches out of the upload, and the CNAME ssg
 *   writes and .nojekyll, files only GitHub Pages reads, are removed.
 */

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const NOT_FOUND = "404";
const ROBOTS_META = /<meta name="robots" content="[^"]*">/g;
const UNSERVED = [".meta", ".ssg", ".ssg-cache", ".ssg-plugin-cache.json"];
const PAGES_ONLY = ["CNAME", ".nojekyll"];
const FEEDS = [
  ["rss.xml", "item", /<link>([^<]+)<\/link>/],
  ["atom.xml", "entry", /<link href="([^"]+)"/],
  ["news-sitemap.xml", "url", /<loc>([^<]+)<\/loc>/],
];
// A <script> with no attributes is executable inline code; JSON-LD and
// external scripts carry attributes and are left alone. Matched in any
// case and with any end-tag spacing the HTML parser accepts.
const INLINE_SCRIPT = /<script\s*>([^<]+)<\/script\b[^>]*>/gi;
const ALIGN_STYLE = / style="text-align:(left|center|right)"/g;
const ALIGN_CSS = "/assets/csp-align.css";
const FILTER_STYLE =
  'document.head.appendChild(document.createElement("style"))';
const DETACHED_STYLE = 'document.createElement("style")';
// What the zone's script-src 'self' and style-src 'self' still block: a
// script element without src (other than JSON-LD), a <style> element, a
// style attribute and an event-handler attribute, in any case.
// A shields.io badge, with the link around it when there is one, and a
// paragraph the badges leave empty.
const BADGE =
  /(?:<a\b[^>]*>\s*)?<img\b[^>]*\ssrc\s*=\s*["']?https:\/\/img\.shields\.io\/[^>]*>(?:\s*<\/a\s*>)?/gi;
const EMPTY_PARAGRAPH = /<p\b[^>]*>\s*<\/p\s*>/gi;
const BLOCKED = [
  /<img\b[^>]*\ssrc\s*=\s*["']?(?!https:\/\/cloudcdn\.pro\/)(?:https?:)?\/\//i,
  /<script\b(?![^>]*\ssrc\s*=)(?![^>]*\stype\s*=\s*["']?application\/ld\+json)[^>]*>/i,
  /<style\b/i,
  /<[a-z][^>]*\sstyle\s*=/i,
  /<[a-z][^>]*\son[a-z]+\s*=/i,
];

/** Whether a feed or sitemap URL points at the 404 page. */
export function isNotFound(url) {
  return url.replace(/\/+$/, "").endsWith(`/${NOT_FOUND}`);
}

/** Move 404/index.html to 404.html, marked noindex. */
export function publishNotFound(site) {
  const source = path.join(site, NOT_FOUND, "index.html");
  if (!fs.existsSync(source)) {
    throw new Error(`${source} is missing; is website/content/404.md there?`);
  }
  const html = fs.readFileSync(source, "utf8");
  const robots = html.match(ROBOTS_META) ?? [];
  if (robots.length !== 1) {
    throw new Error(
      `expected one robots meta in ${source}, found ${robots.length}`,
    );
  }
  const noindex = html.replace(
    ROBOTS_META,
    '<meta name="robots" content="noindex, follow">',
  );
  fs.writeFileSync(path.join(site, "404.html"), noindex);
  fs.rmSync(path.join(site, NOT_FOUND), { recursive: true });
}

/** Remove every <tag> element of an XML feed whose link is the 404 page. */
function pruneXml(file, tag, link) {
  const element = new RegExp(`\\s*<${tag}>[\\s\\S]*?</${tag}>`, "g");
  const xml = fs.readFileSync(file, "utf8");
  const kept = xml.replace(element, (match) => {
    const found = match.match(link);
    return found && isNotFound(found[1]) ? "" : match;
  });
  fs.writeFileSync(file, kept);
}

/** Drop the 404 page from the RSS, Atom and JSON feeds and the news sitemap. */
export function pruneFeeds(site) {
  for (const [name, tag, link] of FEEDS) {
    const file = path.join(site, name);
    if (fs.existsSync(file)) pruneXml(file, tag, link);
  }
  const jsonFeed = path.join(site, "feed.json");
  if (!fs.existsSync(jsonFeed)) return;
  const feed = JSON.parse(fs.readFileSync(jsonFeed, "utf8"));
  feed.items = (feed.items ?? []).filter((item) => !isNotFound(item.url ?? ""));
  fs.writeFileSync(jsonFeed, `${JSON.stringify(feed, null, 2)}\n`);
}

/** Every .html file under `dir`, recursively. */
function htmlFiles(dir) {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

/** The site path of the external file holding an inline script's code. */
function scriptFile(site, code, written) {
  const name = `/assets/inline-${createHash("sha256").update(code).digest("hex").slice(0, 16)}.js`;
  if (!written.has(name)) {
    fs.mkdirSync(path.join(site, "assets"), { recursive: true });
    fs.writeFileSync(path.join(site, name), `${code}\n`);
    written.add(name);
  }
  return name;
}

/** One page with its inline scripts and alignment styles made external. */
function externalizePage(site, html, written) {
  const scripts = html.replace(
    INLINE_SCRIPT,
    (_, code) => `<script src="${scriptFile(site, code, written)}"></script>`,
  );
  const stripped = scripts.replace(BADGE, "");
  // Only a page that lost badges loses the paragraphs they leave empty.
  const unbadged =
    stripped === scripts ? scripts : stripped.replace(EMPTY_PARAGRAPH, "");
  const aligned = unbadged.replace(ALIGN_STYLE, ' class="csp-align-$1"');
  if (aligned === unbadged) return aligned;
  return aligned.replace(
    "</head>",
    `<link rel="stylesheet" href="${ALIGN_CSS}"></head>`,
  );
}

/**
 * Move every inline script and table alignment out of the site's pages;
 * throw, naming the pages, when inline code the policy blocks remains.
 * Returns the number of pages changed.
 */
export function externalizeInline(site) {
  const written = new Set();
  const blocked = [];
  let changed = 0;
  for (const file of htmlFiles(site)) {
    const html = fs.readFileSync(file, "utf8");
    const out = externalizePage(site, html, written);
    if (out !== html) {
      fs.writeFileSync(file, out);
      changed += 1;
    }
    if (BLOCKED.some((pattern) => pattern.test(out)))
      blocked.push(path.relative(site, file));
  }
  if (blocked.length) {
    throw new Error(
      `inline code the CSP blocks is left in: ${blocked.join(", ")}`,
    );
  }
  const css = [
    ".csp-align-left{text-align:left}",
    ".csp-align-center{text-align:center}",
    ".csp-align-right{text-align:right}",
  ];
  fs.mkdirSync(path.join(site, "assets"), { recursive: true });
  fs.writeFileSync(path.join(site, ALIGN_CSS), `${css.join("\n")}\n`);
  return changed;
}

/**
 * Stop each TypeDoc main.js under `site` attaching its filter <style>;
 * throw when one no longer has the call (a TypeDoc upgrade moved it).
 * Returns the number of scripts changed.
 */
export function detachFilterStyle(site) {
  const scripts = fs
    .readdirSync(site, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === "main.js")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => path.basename(path.dirname(file)) === "assets");
  for (const file of scripts) {
    const code = fs.readFileSync(file, "utf8");
    if (!code.includes(FILTER_STYLE)) {
      throw new Error(
        `${path.relative(site, file)} no longer attaches TypeDoc's filter <style>; check the CSP fix`,
      );
    }
    fs.writeFileSync(file, code.replaceAll(FILTER_STYLE, DETACHED_STYLE));
  }
  return scripts.length;
}

/** Prepare `site` for Workers static assets; returns pages changed. */
export function prepareForWorkers(site) {
  publishNotFound(site);
  pruneFeeds(site);
  const changed = externalizeInline(site);
  detachFilterStyle(site);
  fs.writeFileSync(
    path.join(site, ".assetsignore"),
    `${UNSERVED.join("\n")}\n`,
  );
  for (const name of PAGES_ONLY)
    fs.rmSync(path.join(site, name), { force: true });
  return changed;
}
