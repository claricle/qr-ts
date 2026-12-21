#!/usr/bin/env bash
# Rebuild the vendored wasm from the eikomatrix-qr crate version in
# Cargo.toml and update BUILT_FROM. Requires wasm-pack (--target nodejs)
# and rustup's wasm32 target.
#
# The eikomatrix-qr dependency in Cargo.toml is a crates.io version; the
# version recorded in BUILT_FROM is read from that line.
set -eu

HERE="$(cd "$(dirname "$0")/.." && pwd)"
QR_VERSION="$(sed -n 's/^eikomatrix-qr = "\([^"]*\)"/\1/p' "$HERE/Cargo.toml" | head -1)"
if [ -z "$QR_VERSION" ]; then
  echo "eikomatrix-qr version not found in Cargo.toml" >&2
  exit 1
fi

export PATH="$HOME/.cargo/bin:$PATH"
cd "$HERE"

rm -rf pkg
wasm-pack build --release --target=nodejs

mkdir -p vendor/qr-wasm
cp pkg/qr_bg.wasm pkg/qr_bg.wasm.d.ts pkg/qr.d.ts vendor/qr-wasm/
cp pkg/qr.js vendor/qr-wasm/qr.cjs
rm -f vendor/qr-wasm/qr.js
cp LICENSE vendor/qr-wasm/LICENSE

{
  echo "$QR_VERSION"
  echo "built with: wasm-pack build --release --target=nodejs (eikomatrix-qr $QR_VERSION from crates.io)"
} > vendor/qr-wasm/BUILT_FROM

echo "vendored wasm built from eikomatrix-qr $QR_VERSION"
