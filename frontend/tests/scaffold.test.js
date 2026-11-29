import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

test("frontend uses Next.js 16 and React 19", () => {
  assert.match(packageJson.dependencies.next, /16\./);
  assert.match(packageJson.dependencies.react, /19\./);
  assert.match(packageJson.dependencies["react-dom"], /19\./);
});

test("frontend uses the Node test runner", () => {
  assert.match(packageJson.scripts.test, /node --test/);
});
