#!/usr/bin/env bash
# Rebuild the vendored wasm from the pinned qr-rs revision and update
# BUILT_FROM. Requires wasm-pack (--target nodejs) and rustup's wasm32
# target.
#
# The qr-core git dependency in Cargo.toml is pinned to the rev recorded
# in BUILT_FROM; update both together when moving to a new qr-rs main.
set -eu

HERE="$(cd "$(dirname "$0")/.." && pwd)"
QR_RS_REV="27784a0aa984eccf21725efa6f771bc40721c857"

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
  echo "$QR_RS_REV"
  echo "built with: wasm-pack build --release --target=nodejs (qr-core git rev $QR_RS_REV)"
} > vendor/qr-wasm/BUILT_FROM

echo "vendored wasm built from qr-rs $QR_RS_REV"
