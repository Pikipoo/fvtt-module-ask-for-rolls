import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

let root: string;
let target: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "deploy test "));
  target = path.join(root, "target");
  fs.mkdirSync(path.join(root, "scripts"));
  fs.copyFileSync("scripts/deploy.sh", path.join(root, "scripts/deploy.sh"));
  fs.mkdirSync(path.join(root, "dist"));
  fs.writeFileSync(path.join(root, "dist/module.json"), "{}");
});

afterEach(() => fs.rmSync(root, { recursive: true }));

function deploy(input: string) {
  return spawnSync("bash", [path.join(root, "scripts/deploy.sh")], {
    input,
    encoding: "utf-8",
    // Always overridden: an inherited value would point at a real install.
    env: { ...process.env, DEPLOY_DIST_PATH: target },
  });
}

function createTarget() {
  fs.mkdirSync(target);
  fs.writeFileSync(path.join(target, "stale"), "");
}

test.each(["y\n", ""])("creates a missing target given input %j", (input) => {
  expect(deploy(input).status).toBe(0);
  expect(fs.readdirSync(target)).toEqual(["module.json"]);
});

test("replaces an existing target once confirmed", () => {
  createTarget();
  expect(deploy("y\n").status).toBe(0);
  expect(fs.readdirSync(target)).toEqual(["module.json"]);
});

test.each(["n\n", "\n", ""])("leaves the target alone on answer %j", (answer) => {
  createTarget();
  const result = deploy(answer);
  expect(fs.readdirSync(target)).toEqual(["stale"]);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(target);
});

test("leaves the target alone when dist is not built", () => {
  createTarget();
  fs.rmSync(path.join(root, "dist/module.json"));
  const result = deploy("y\n");
  expect(fs.readdirSync(target)).toEqual(["stale"]);
  expect(result.status).toBe(1);
});
