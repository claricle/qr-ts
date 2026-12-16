import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
  name: string;
  version: string;
  license: string;
  main: string;
  types: string;
  exports: Record<string, { types: string; default: string }>;
  files: string[];
};
const cargo = readFileSync(join(root, "Cargo.toml"), "utf8");

describe("package", () => {
  it("declares the npm entry points and ships the wasm vendor tree", () => {
    assert.equal(pkg.name, "@claricle/qr");
    assert.equal(pkg.version, "0.1.0");
    assert.equal(pkg.license, "BSD-2-Clause");
    assert.equal(pkg.main, "dist/index.js");
    assert.equal(pkg.types, "dist/index.d.ts");
    assert.deepEqual(pkg.exports["."], {
      types: "./dist/index.d.ts",
      default: "./dist/index.js",
    });
    assert.ok(pkg.files.includes("dist/"));
    assert.ok(pkg.files.includes("vendor/qr-wasm/"));

    // The build output the entry points name is present.
    assert.ok(existsSync(join(root, pkg.main)));
    assert.ok(existsSync(join(root, pkg.types)));
  });

  it("vendors the wasm build from the qr-core revision pinned in Cargo.toml", () => {
    const vendor = join(root, "vendor", "qr-wasm");
    for (const file of ["qr.cjs", "qr_bg.wasm", "qr.d.ts", "qr_bg.wasm.d.ts"]) {
      assert.ok(existsSync(join(vendor, file)), `missing vendor/qr-wasm/${file}`);
    }
    const pinned = /qr-core\s*=\s*\{[^}]*rev\s*=\s*"([0-9a-f]{40})"/.exec(cargo)?.[1];
    assert.ok(pinned, "Cargo.toml must pin qr-core to a full git rev");
    const builtFrom = readFileSync(join(vendor, "BUILT_FROM"), "utf8").trim().split("\n");
    assert.equal(builtFrom[0], pinned);
  });
});
