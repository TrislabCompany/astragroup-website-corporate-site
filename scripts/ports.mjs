// The site's local ports, from ports.json (docs/local-ports.md).
//   node scripts/ports.mjs pages [--ip <address>]   # `pnpm pages`: serves dist/ as Cloudflare Pages does
//   node scripts/ports.mjs set <block>              # `pnpm ports set <block>`: moves the site to its block
// `set` also names the Compose project after the repository (the name in
// package.json). The check of every port is scripts/ports.test.mjs, run by
// `pnpm test:unit`; Docker Compose and quality.mjs use this file too.

import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "yaml";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** A port's place in its block: block n owns 20000 + 100n to 20099 + 100n. */
export const OFFSETS = { app: 0, app_dev: 6, app_preview: 8, inspector: 21 };
/** The blocks a website may take; 10 is the template's own. */
export const BLOCKS = { first: 10, last: 99 };
const TEMPLATE_NAME = "tl-template-website";

/** The files that repeat the ports or the project name, which `set` rewrites. */
export const REPEATED_IN = ["docker-compose.yml", "docs/local-ports.md", "docs/getting-started.md", "README.md"];

/** The content of ports.json for a block. */
export function portsFor(block) {
  if (!Number.isInteger(block) || block < BLOCKS.first || block > BLOCKS.last) {
    throw new Error(`ports: the block is a whole number from ${BLOCKS.first} to ${BLOCKS.last}, not ${block}`);
  }
  return { block, ports: Object.fromEntries(Object.entries(OFFSETS).map(([name, offset]) => [name, 20000 + 100 * block + offset])) };
}

export const readPorts = (root = ROOT) => JSON.parse(readFileSync(join(root, "ports.json"), "utf8"));

/**
 * The text of one file with the ports of `from` replaced by those of `to`, and the
 * Compose project named `name`. The defaults of Astro (4321) and Wrangler (8788),
 * left in an older README, move too.
 */
export function moveToBlock(file, text, from, to, name) {
  const next = new Map(Object.keys(OFFSETS).map((key) => [String(from.ports[key]), String(to.ports[key])]));
  let out = text
    .replace(/(?<![\w.])\d{5}\b(?!\.\d)/g, (port) => next.get(port) ?? port)
    .replace(/(localhost|127\.0\.0\.1):4321\b/g, `$1:${to.ports.app_dev}`)
    .replace(/(localhost|127\.0\.0\.1):8788\b/g, `$1:${to.ports.app}`)
    .replace(/^(\*\*Block:\*\* )\d+/m, `$1${to.block}`);
  if (file === "docker-compose.yml") out = out.replace(/^name:.*$/m, `name: ${name}`);
  return out;
}

/** A site still named like the template would share the template's Compose project. */
export function assertOwnName(block, name) {
  if (block !== BLOCKS.first && name === TEMPLATE_NAME) {
    throw new Error(`ports: package.json still has the name "${TEMPLATE_NAME}". Set "name" to this repository's name first.`);
  }
}

/** The arguments of `wrangler` that serve `dir` as Cloudflare Pages does. */
export function pagesArgs(dir, { ports }, { port = ports.app, ip = "127.0.0.1" } = {}) {
  return ["pages", "dev", dir, "--port", String(port), "--ip", ip, "--inspector-port", String(ports.inspector)];
}

// ------------------------------------------------------------------ the check

const SKIP_FOLDERS = new Set([".git", "node_modules", "dist", ".astro", ".quality", ".wrangler", ".lighthouseci"]);
// History, tests (their addresses are examples), lock files and the site's content name no port of ours.
const NOT_CHECKED = /^(docs\/upgrading\/|src\/content\/)|\.test\.mjs$|(^|\/)pnpm-lock\.yaml$|\.local\./;
const TEXT = /\.(md|mjs|js|ts|astro|json|ya?ml|toml|tmpl)$|(^|\/)(Dockerfile|_headers)$/;

/** The repository's files that could name a port, by path. */
export function repoFiles(root = ROOT, dir = root, out = {}) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_FOLDERS.has(entry.name)) repoFiles(root, path, out);
      continue;
    }
    const name = relative(root, path).split(sep).join("/");
    if (TEXT.test(name) && !NOT_CHECKED.test(name)) out[name] = readFileSync(path, "utf8");
  }
  return out;
}

const FIXED_PORT = [
  /(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):(\d+)/g,
  /--(?:inspector-)?port[= ]+(\d+)/g,
  // `port`, `PORT`, `_PORT` or `serverPort`, never the end of a word such as "report" or "Support".
  /(?:(?<![A-Za-z])(?:port|Port|PORT)|(?<=[a-z0-9])Port)["']?\s*(?:\?\?|\|\||[:=])\s*["']?(\d{3,5})/g,
];

/** Everything that disagrees with ports.json, one line each. `packageName` is the repository's name. */
export function problems({ files, packageName }) {
  const found = [];
  const config = JSON.parse(files["ports.json"] ?? "{}");
  let expected;
  try {
    expected = portsFor(config.block);
  } catch (error) {
    return [`ports.json: ${error.message}`];
  }
  if (JSON.stringify(config) !== JSON.stringify(expected)) {
    found.push(`ports.json: block ${config.block} has ${JSON.stringify(expected.ports)} (20000 + 100 x block + the port's place)`);
  }
  const ours = new Set(Object.values(expected.ports));

  const compose = parse(files["docker-compose.yml"] ?? "") ?? {};
  if (compose.name !== packageName) found.push(`docker-compose.yml: name must be the repository's, "${packageName}"; run pnpm ports set <block>`);
  const published = Object.values(compose.services ?? {}).flatMap((service) => service.ports ?? []);
  for (const mapping of published) {
    const [, host, inside] = /^127\.0\.0\.1:(\d+):(\d+)$/.exec(String(mapping)) ?? [];
    if (!host || host !== inside || !ours.has(Number(host))) {
      found.push(`docker-compose.yml: publish "127.0.0.1:<port>:<port>" with a port of ports.json, not "${JSON.stringify(mapping)}"`);
    }
  }
  if (!published.includes(`127.0.0.1:${expected.ports.app}:${expected.ports.app}`)) found.push(`docker-compose.yml: publish the app port ${expected.ports.app}`);

  const docs = (files["docs/local-ports.md"] ?? "").split(/\r?\n/);
  for (const [name, port] of Object.entries(expected.ports)) {
    if (!docs.some((line) => line.includes(`\`${name}\``) && line.includes(String(port)))) {
      found.push(`docs/local-ports.md: describe \`${name}\` with its port ${port} in one line`);
    }
  }

  for (const [file, text] of Object.entries(files)) {
    text.split(/\r?\n/).forEach((line, i) => {
      const fixed = new Set(FIXED_PORT.flatMap((pattern) => [...line.matchAll(pattern)].map((m) => Number(m[1]))));
      for (const port of fixed) {
        if (!ours.has(port)) found.push(`${file}:${i + 1}: port ${port} is not in ports.json (docs/local-ports.md)`);
      }
      if (/exec wrangler pages\s+dev/.test(line)) found.push(`${file}:${i + 1}: use \`pnpm pages\`: a bare wrangler picks its own ports`);
    });
  }
  return found;
}

// ------------------------------------------------------------------- command

function set(block) {
  const from = readPorts();
  const to = portsFor(block);
  const { name } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assertOwnName(block, name);
  writeFileSync(join(ROOT, "ports.json"), `${JSON.stringify(to, null, 2)}\n`);
  for (const file of REPEATED_IN) {
    const path = join(ROOT, file);
    if (existsSync(path)) writeFileSync(path, moveToBlock(file, readFileSync(path, "utf8"), from, to, name));
  }
  console.log(`ports: ${name} is on block ${block}, the app on ${to.ports.app}`);
}

function pages(ip) {
  // Wrangler's own script, not `pnpm exec`: the same on Windows and in the container.
  const wrangler = join(ROOT, "node_modules/wrangler/bin/wrangler.js");
  const child = spawn(process.execPath, [wrangler, ...pagesArgs("dist", readPorts(), { ip })], { cwd: ROOT, stdio: "inherit" });
  child.on("exit", (code) => process.exit(code ?? 1));
}

function main([command, ...args]) {
  if (command === "pages") return pages(args[0] === "--ip" ? args[1] : undefined);
  if (command === "set" && args.length === 1) return set(Number(args[0]));
  console.error("usage: node scripts/ports.mjs pages [--ip <address>] | set <block>");
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
