import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

let out: string;

beforeEach(() => {
  out = fs.mkdtempSync(path.join(os.tmpdir(), "build test "));
});

afterEach(() => fs.rmSync(out, { recursive: true }));

function build(tag = "") {
  const result = spawnSync(
    "node_modules/.bin/vite",
    ["build", "--outDir", out, "--emptyOutDir"],
    { encoding: "utf-8", env: { ...process.env, GH_TAG: tag } }
  );
  expect(result.status, result.stderr).toBe(0);
  return JSON.parse(read("module.json"));
}

function read(file: string) {
  return fs.readFileSync(path.join(out, file), "utf-8");
}

test("a tagged build takes its version and download URL from the tag", () => {
  const manifest = build("v9.8.7");
  expect(manifest.version).toBe("9.8.7");
  expect(manifest.download).toBe(
    "https://github.com/Pikipoo/fvtt-module-ask-for-rolls/releases/download/v9.8.7/module.zip"
  );
});

test("a tagged build has no source map", () => {
  build("v9.8.7");
  expect(fs.readdirSync(path.join(out, "scripts"))).toEqual(["module.js"]);
  expect(read("scripts/module.js")).not.toContain("sourceMappingURL");
});

test("an untagged build takes its version from package.json", () => {
  const manifest = build();
  const { version } = JSON.parse(fs.readFileSync("package.json", "utf-8"));
  expect(manifest.version).toBe(version);
  expect(manifest).not.toHaveProperty("download");
});

test("every file the manifest lists is built", () => {
  const manifest = build();
  const files = [
    ...manifest.esmodules,
    ...manifest.styles,
    ...manifest.languages.map((language: { path: string }) => language.path),
  ];
  expect(files).not.toHaveLength(0);
  for (const file of files) {
    expect(fs.existsSync(path.join(out, file)), file).toBe(true);
  }
});

test("names survive the build", () => {
  build();
  expect(read("scripts/module.js")).toContain("function onInit(");
});
