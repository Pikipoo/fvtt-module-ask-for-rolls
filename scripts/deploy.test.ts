import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

let root: string;
let foundry: string;
let modules: string;
let target: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "deploy test "));
  foundry = path.join(root, "foundry vtt");
  modules = path.join(foundry, "Data/modules");
  target = path.join(modules, "test-module");
  fs.mkdirSync(modules, { recursive: true });
  fs.mkdirSync(path.join(root, "scripts"));
  fs.copyFileSync("scripts/deploy.sh", path.join(root, "scripts/deploy.sh"));
  fs.mkdirSync(path.join(root, "dist"));
  fs.writeFileSync(path.join(root, "dist/module.json"), '{ "id": "test-module" }');
});

afterEach(() => fs.rmSync(root, { recursive: true }));

function deploy(input: string) {
  return spawnSync("bash", [path.join(root, "scripts/deploy.sh")], {
    input,
    encoding: "utf-8",
    // Always overridden: an inherited value would point at a real install.
    env: { ...process.env, FOUNDRY_INSTALL_PATH: foundry },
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

test("leaves other modules alone", () => {
  createTarget();
  fs.mkdirSync(path.join(modules, "other-module"));
  expect(deploy("y\n").status).toBe(0);
  expect(fs.readdirSync(modules)).toEqual(["other-module", "test-module"]);
});

test("rejects a directory that has no Data/modules", () => {
  fs.rmSync(path.join(foundry, "Data"), { recursive: true });
  const result = deploy("y\n");
  expect(fs.readdirSync(foundry)).toEqual([]);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(modules);
});

test.each(["{}", '{ "id": "" }'])("leaves every module alone on manifest %s", (manifest) => {
  createTarget();
  fs.writeFileSync(path.join(root, "dist/module.json"), manifest);
  const result = deploy("y\n");
  expect(fs.readdirSync(modules)).toEqual(["test-module"]);
  expect(fs.readdirSync(target)).toEqual(["stale"]);
  expect(result.status).not.toBe(0);
});

test("requires an install path", () => {
  foundry = "";
  const result = deploy("y\n");
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain("FOUNDRY_INSTALL_PATH");
});
