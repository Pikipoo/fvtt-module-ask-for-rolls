/// <reference types="vitest/config" />
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { configDefaults } from "vitest/config";

// Set only when publishing a release.
const tag = process.env.GH_TAG;

export default defineConfig({
  test: {
    // Agents' git worktrees hold copies of the tests.
    exclude: [...configDefaults.exclude, ".claude/**"],
    coverage: {
      include: ["src/ts"],
      // json-summary feeds the README's coverage badge in CI.
      reporter: ["text", "json-summary"],
    },
  },
  build: {
    sourcemap: !tag,
    // Foundry builds sheet ids from class names, so they must not be mangled.
    minify: false,
    lib: {
      entry: "src/ts/module.ts",
      formats: ["es"],
      fileName: () => "scripts/module.js",
      cssFileName: "style",
    },
  },
  plugins: [foundryManifest()],
});

function foundryManifest(): Plugin {
  return {
    name: "foundry-manifest",
    apply: "build",
    buildStart() {
      // Vite copies public/ on every build but does not watch it.
      this.addWatchFile(resolve("public"));
    },
    async generateBundle() {
      const [manifest, pkg] = await Promise.all(
        ["src/module.json", "package.json"].map(async (file) =>
          JSON.parse(await readFile(file, "utf-8"))
        )
      );
      manifest.version = tag ? tag.replace(/^v/, "") : pkg.version;
      if (tag) {
        manifest.download = `${manifest.url}/releases/download/${tag}/module.zip`;
      }
      this.emitFile({
        type: "asset",
        fileName: "module.json",
        source: JSON.stringify(manifest, null, 2),
      });
    },
  };
}
