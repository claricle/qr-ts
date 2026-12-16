# @claricle/qr

TypeScript bindings for [qr-core](https://github.com/claricle/qr-rs) — the
Claricle QR Code (ISO/IEC 18004) model and encoder — via
[wasm-bindgen](https://github.com/rustwasm/wasm-bindgen).

This repository is the sibling of `claricle/qr-rs` and mirrors the
[parsanol-ts](https://github.com/parsanol/parsanol-ts) layout: a vendored
wasm build (`vendor/qr-wasm/`), a TypeScript wrapper (`src/index.ts`),
`node:test` tests, and npm packaging.

## Install

    npm install @claricle/qr

## Usage

```ts
import { make, makeMicro } from "@claricle/qr";

const qr = make("HELLO WORLD");
qr.version;      // 1
qr.width;        // 21 (modules, excluding the quiet zone)
qr.errorLevel;   // "M"
qr.matrix[0][0]; // true — the top-left finder module is dark

const svg = qr.svg();             // SVG document string
const png = qr.png({ scale: 4 }); // Uint8Array (RGBA PNG)

const micro = makeMicro("12345"); // Micro QR, M1
micro.kind;       // "micro-qr"
micro.errorLevel; // null — M1 has no error-correction level
micro.width;      // 11
```

## API

### `make(text, options?)`

Encodes `text` as a QR Code symbol and returns a `QrCode`.

| option    | values                       | default             |
| --------- | ---------------------------- | ------------------- |
| `error`   | `"L"`, `"M"`, `"Q"`, `"H"`   | `"M"`               |
| `version` | 1–40                         | smallest that fits  |
| `mask`    | 0–7                          | lowest-penalty mask |
| `eci`     | ECI assignment number        | none                |

`QrCode.make(text, options?)` is the same as the free `make` function.

### `makeMicro(text, options?)`

Encodes `text` as a Micro QR Code symbol (M1–M4).

| option    | values                                                  | default                         |
| --------- | ------------------------------------------------------- | ------------------------------- |
| `error`   | `"L"`, `"M"`, `"Q"` (M1 has none; M2–M3 L/M; M4 L/M/Q)  | version default (`L`; M1 none)  |
| `version` | 1–4 (M1–M4)                                             | smallest that fits              |
| `mask`    | 0–3                                                     | highest-scoring mask            |

`QrCode.makeMicro(text, options?)` is the same as the free `makeMicro`
function.

### `QrCode`

| member                  | description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| `kind`                  | `"qr"`, `"micro-qr"` or `"rmqr"`                               |
| `version`               | symbol version (1–40 for QR Code; 1–4 for Micro QR)            |
| `width`, `height`       | module grid size, excluding the quiet zone                     |
| `mask`                  | data mask pattern number                                       |
| `errorLevel`            | `"L"` / `"M"` / `"Q"` / `"H"`, or `null` for Micro QR M1       |
| `quietZone`             | quiet zone in modules (4 for QR Code; 2 for Micro QR)          |
| `matrix`                | `boolean[][]`, `matrix[row][column]`, `true` = dark            |
| `modules`               | `Uint8Array` of the grid in row-major order, `1` = dark        |
| `module(row, column)`   | `boolean \| undefined` (`undefined` out of bounds)             |
| `isDark(row, column)`   | `boolean`; out-of-bounds reads are `false`                     |
| `toAscii()`             | `#` dark / `.` light, one line per row                        |
| `svg(options?)`         | SVG document string                                            |
| `png(options?)`         | RGBA PNG as a `Uint8Array`                                     |
| `free()`                | release the wasm memory backing the matrix                     |

`svg(options)`:

| option   | values                                  | default                      |
| -------- | --------------------------------------- | ---------------------------- |
| `sizeMm` | output width in millimetres             | 32                           |
| `border` | quiet zone in modules                   | the symbol's quiet zone      |
| `dark`   | CSS colour                              | `"#000000"`                  |
| `light`  | CSS colour                              | `"#ffffff"`                  |
| `shape`  | `"square"`, `"rounded"`, `"dot"`        | `"square"`                   |

`png(options)`:

| option   | values                        | default                      |
| -------- | ----------------------------- | ---------------------------- |
| `scale`  | pixels per module             | 4                            |
| `border` | quiet zone in modules         | the symbol's quiet zone      |
| `dark`   | RGBA tuple, each channel 0–255 | `[0, 0, 0, 255]`            |
| `light`  | RGBA tuple, each channel 0–255 | `[255, 255, 255, 255]`      |

Encoding failures throw an `Error` carrying the qr-core message (for
example `invalid version 0` or `data does not fit into the symbol`).

## Development

    npm install
    npm test          # build + run the node:test suite against vendor/qr-wasm/

Layout:

* `src/lib.rs` — wasm-bindgen crate (`qr-wasm`, `cdylib` + `rlib`) exposing
  the qr-core API as the raw wasm surface.
* `src/index.ts` — the TypeScript wrapper (`QrCode`, `make`, `makeMicro`)
  that loads `vendor/qr-wasm/qr.cjs` lazily.
* `vendor/qr-wasm/` — the committed wasm build (`qr.cjs`, `qr_bg.wasm`,
  declarations, `BUILT_FROM`).
* `test/` — `node:test` suites: encoding vectors, SVG/PNG projections,
  package metadata.

`qr-core` is not yet published on crates.io, so `Cargo.toml` pins it as a
git dependency to a fixed `claricle/qr-rs` revision.
`vendor/qr-wasm/BUILT_FROM` records the revision the committed wasm was
built from; `npm run refresh-wasm` rebuilds it (needs `wasm-pack` and the
`wasm32-unknown-unknown` target):

    npm run refresh-wasm

Move the `rev` in `Cargo.toml` and `QR_RS_REV` in
`scripts/refresh-wasm.sh` together with the rebuild.

## License

BSD-2-Clause — see [LICENSE](LICENSE).
