import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { assertOwnName, moveToBlock, pagesArgs, portsFor, problems, readPorts, REPEATED_IN, repoFiles } from "./ports.mjs";

const packageName = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).name;

test("every port of this repository is the one in ports.json", () => {
  assert.deepEqual(problems({ files: repoFiles(), packageName }), []);
});

test("a block's ports follow the formula, and blocks outside 10 to 99 are refused", () => {
  assert.deepEqual(portsFor(10).ports, { app: 21000, app_dev: 21006, app_preview: 21008, inspector: 21021 });
  assert.equal(portsFor(99).ports.inspector, 29921);
  for (const block of [9, 100, 11.5, Number("x")]) assert.throws(() => portsFor(block), /from 10 to 99/);
});

/** The smallest repository that passes, on block 11. */
function good() {
  const { ports } = portsFor(11);
  return {
    "ports.json": JSON.stringify(portsFor(11)),
    "docker-compose.yml": `name: site\nservices:\n  site:\n    ports:\n      - "127.0.0.1:${ports.app}:${ports.app}"\n`,
    "docs/local-ports.md": Object.entries(ports).map(([name, port]) => `| \`${name}\` | ${port} |`).join("\n"),
  };
}
const check = (changes) => problems({ files: { ...good(), ...changes }, packageName: "site" });

test("a repository that agrees has no problems", () => {
  assert.deepEqual(check({}), []);
});

test("a port that is not in ports.json is named with its file and line", () => {
  const text = [
    "open http://localhost:4321",
    "server: { port: 3000 }",
    "wrangler dev --port 8788",
    "const PORT = Number(process.env.PORT ?? 8080);",
    "see http://localhost:21100",
    "pnpm exec wrangler pages dev dist",
  ].join("\n");
  const found = check({ "docs/x.md": text });
  assert.equal(found.length, 5);
  assert.match(found[0], /^docs\/x\.md:1: port 4321/);
  assert.match(found[4], /pnpm pages/);
});

test("the word port is found on its own and in camelCase, not at the end of another word", () => {
  for (const line of ["port: 3000", "PORT=3000", "APP_PORT = 3000", "serverPort: 3000", '"Port": 3000']) {
    assert.equal(check({ "docs/x.md": line }).length, 1, line);
  }
  assert.deepEqual(check({ "docs/x.md": "report: 2025\nSupport: 080 1234\nexport: 100\nREPORT: 2025" }), []);
});

test("a site named like the template can't take a block of its own", () => {
  assert.throws(() => assertOwnName(11, "tl-template-website"), /package\.json/);
  assert.doesNotThrow(() => assertOwnName(10, "tl-template-website"));
  assert.doesNotThrow(() => assertOwnName(11, "example-website"));
});

test("ports.json, the Compose project and the published ports must agree", () => {
  assert.match(check({ "ports.json": JSON.stringify({ block: 11, ports: { app: 21100 } }) }).join(), /20000 \+ 100 x block/);
  const compose = good()["docker-compose.yml"];
  assert.match(check({ "docker-compose.yml": compose.replace("name: site", "name: other") }).join(), /repository's, "site"/);
  assert.match(check({ "docker-compose.yml": compose.replace("127.0.0.1:", "") }).join(), /publish "127\.0\.0\.1/);
  assert.match(check({ "docs/local-ports.md": "" }).join(), /describe `inspector`/);
});

test("set moves every repeated number and the project name to the new block", () => {
  const from = readPorts();
  const to = portsFor(12);
  const files = Object.fromEntries(REPEATED_IN.map((file) => [file, repoFiles()[file]]));
  const moved = Object.fromEntries(Object.entries(files).map(([file, text]) => [file, moveToBlock(file, text, from, to, "site")]));
  moved["ports.json"] = JSON.stringify(to);
  assert.deepEqual(problems({ files: moved, packageName: "site" }), []);
});

test("set also moves the tools' own defaults left in an older README", () => {
  const out = moveToBlock("README.md", "<http://localhost:4321> http://127.0.0.1:8788/en", portsFor(10), portsFor(11), "site");
  assert.equal(out, "<http://localhost:21106> http://127.0.0.1:21100/en");
});

test("the Pages-like server takes its ports from ports.json", () => {
  assert.deepEqual(pagesArgs("dist", portsFor(11)), ["pages", "dev", "dist", "--port", "21100", "--ip", "127.0.0.1", "--inspector-port", "21121"]);
});
