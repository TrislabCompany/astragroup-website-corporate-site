import assert from "node:assert/strict";
import { test } from "node:test";
import { checks } from "./precheck.mjs";

test("a document change lints Markdown only", () => {
  assert.deepEqual(
    checks(["docs/a.md"]).map((c) => c.name),
    ["markdown lint"],
  );
});

test("site content is not linted as Markdown", () => {
  assert.ok(!checks(["src/content/services/en/a.md"]).some((c) => c.name === "markdown lint"));
});
