// @ts-check
import { readFile, writeFile } from "node:fs/promises";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import local from "./ports.json" with { type: "json" };
import { alternatesOfPage, sitemapWithoutNoindex } from "./src/components/seo/sitemap.mjs";
import site, { languages } from "./src/site.config";

// With two or more languages every page lives under its language (/en,
// /sl/about), and "/" leads to the default one. With one language there is no
// prefix and no redirect. src/i18n/index.ts follows the same rule.
//
// No address ends in a slash, except "/" itself: build.format "file" writes
// /en/about as en/about.html and /en as en.html, and Cloudflare Pages serves
// them there and redirects /en/about/ to /en/about.
const prefixed = languages.length > 1;
const root = `${site.url}/`;
const dist = new URL("./dist/", import.meta.url);

/** @param {string} url */
function canonical(url) {
  if (url === root) return url;
  return url.replace(/\/+$/, "");
}

// "/" leads to the default language. Astro's redirect is a page with a
// meta refresh, which search engines treat as weaker than a real redirect, so
// Cloudflare Pages also gets dist/_redirects: a 301 from "/" that it answers
// before it serves any file. The Astro page stays for `pnpm preview`. A
// site's own redirects (public/_redirects, which Astro copies to dist/ first,
// such as the addresses of an earlier site) are kept after that line.
/** @type {import("astro").AstroIntegration} */
const rootRedirect = {
  name: "root-redirect",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      if (!prefixed) return;
      const file = new URL("_redirects", dir);
      const own = await readFile(file, "utf8").catch(() => "");
      await writeFile(file, `/ /${site.defaultLanguage} 301\n${own}`);
    },
  },
};

// output: "static" writes plain files to dist/, which Cloudflare Pages
// serves. Keep it: the site has no server code.
export default defineConfig({
  output: "static",
  site: site.url,
  // The local ports are the site's own block, from ports.json (docs/local-ports.md).
  server: ({ command }) => ({ host: "127.0.0.1", port: command === "preview" ? local.ports.app_preview : local.ports.app_dev }),
  redirects: prefixed ? { "/": `/${site.defaultLanguage}` } : {},
  integrations: [
    rootRedirect,
    // sitemap-index.xml with every page in every language, the other
    // languages of each page and x-default as alternates, as in each page's
    // head. Pages marked noindex are taken out after it (docs/search-engines.md).
    sitemap({
      filter: (page) => !(prefixed && page === root),
      // Same addresses as the canonical links: no trailing slash. Each page's
      // address is in its own language (/sl/o-nas, /en/about), so the
      // alternates come from the page's own hreflang links, x-default
      // included, not from matching paths.
      serialize: async (item) => {
        const url = canonical(item.url);
        return { ...item, url, links: prefixed ? await alternatesOfPage(dist, url) : undefined };
      },
    }),
    sitemapWithoutNoindex(site.url),
  ],
  build: {
    // Styles and scripts go to files under /_astro/, never inline, so the
    // Content-Security-Policy in public/_headers needs no 'unsafe-inline'.
    inlineStylesheets: "never",
    // /en/about is en/about.html, not en/about/index.html (see canonical()).
    format: "file",
  },
  vite: {
    // A taken port stops the server instead of moving it to the next one.
    server: { strictPort: true },
    preview: { strictPort: true },
    build: {
      assetsInlineLimit: 0,
    },
  },
});
