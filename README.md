# @claricle/qr

TypeScript bindings for [qr-core](https://github.com/claricle/qr-rs) — the
Claricle QR Code (ISO/IEC 18004, ISO/IEC 23941) model, encoder and
decoder — via [wasm-bindgen](https://github.com/rustwasm/wasm-bindgen).

This repository is the sibling of `claricle/qr-rs` and mirrors the
[parsanol-ts](https://github.com/parsanol/parsanol-ts) layout: a vendored
wasm build (`vendor/qr-wasm/`), a TypeScript wrapper (`src/index.ts`),
`node:test` tests, and npm packaging.

## Install

    npm install @claricle/qr

## Usage

```ts
import { make, makeMicro, makeRmqr, makeStructured } from "@claricle/qr";

const qr = make("HELLO WORLD");
qr.version;      // 1
qr.width;        // 21 (modules, excluding the quiet zone)
qr.errorLevel;   // "M"
qr.matrix[0][0]; // true — the top-left finder module is dark

const svg = qr.svg();             // SVG document string
const png = qr.png({ scale: 4 }); // Uint8Array (RGBA PNG)

qr.decode();     // { text: "HELLO WORLD", segments: [...], ... }

const micro = makeMicro("12345"); // Micro QR, M1
micro.kind;       // "micro-qr"
micro.errorLevel; // null — M1 has no error-correction level
micro.width;      // 11

const rmqr = makeRmqr("HELLO", { size: "R7x43" });
rmqr.kind;        // "rmqr"
rmqr.height;      // 7

const codes = makeStructured("HELLO WORLD", 2);
codes[0].decode().structuredAppend; // { index: 0, total: 2, parity: 32 }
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
| `fnc1`    | `"first"`, `"00"`–`"99"` or a single letter | none |

`fnc1` applies FNC1 in first position (`"first"`) or in second position
with an Application Indicator (two digits `"00"`–`"99"` or a single ASCII
letter `"A"`–`"Z"` / `"a"`–`"z"`).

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

### `makeRmqr(text, options?)`

Encodes `text` as an rMQR symbol (ISO/IEC 23941) and returns a `QrCode`
with `kind === "rmqr"`.

| option  | values                                   | default                         |
| ------- | ---------------------------------------- | ------------------------------- |
| `error` | `"M"`, `"H"`                             | `"M"`                           |
| `size`  | rMQR size name (e.g. `"R7x43"`, case-insensitive) or `[height, width]` | smallest-area size that fits |
| `eci`   | ECI assignment number                    | none                            |
| `fnc1`  | as for `make`                            | none                            |

`QrCode.makeRmqr(text, options?)` is the same as the free `makeRmqr`
function.

### `makeStructured(text, symbols, options?)`

Splits `text` across `symbols` (1–16) QR Code symbols and returns a
`QrCode[]`. Each symbol carries its Structured Append header (available
through `QrCode.decode().structuredAppend`). Options are as for `make`.

`QrCode.makeStructured(text, symbols, options?)` is the same as the free
`makeStructured` function.

### `makeSegments(segments, options?)`, `makeMicroSegments`, `makeRmqrSegments`

Encode an explicit list of `Segment` values in the given modes, without
automatic mode selection. Options are as for `make`, `makeMicro` and
`makeRmqr` respectively.

```ts
const numeric = Segment.numeric("12345");            // digits 0-9
const alphanumeric = Segment.alphanumeric("HELLO");  // alphanumeric alphabet
const byte = Segment.byte("12345");                  // string | Uint8Array | number[]
const kanji = Segment.kanji(new Uint8Array([0x93, 0x5f])); // Shift JIS pairs
const hanzi = Segment.hanzi([0xb5, 0xe3]);           // GB 2312 pairs

numeric.mode;  // "numeric"
numeric.text;  // "12345"

makeSegments([numeric, alphanumeric]).decode().text; // "12345HELLO"
makeMicroSegments([Segment.numeric("12345")]);       // Micro QR
makeRmqrSegments([alphanumeric], { size: "R7x43" }); // rMQR
```

A string passed to `Segment.byte`/`kanji`/`hanzi` is UTF-8 encoded; a
`number[]` must contain integers in 0..255. Content is validated when
encoding: a character outside the segment's mode or an odd-length
Kanji/Hanzi byte pair throws an `Error`. `QrCode.makeSegments`,
`QrCode.makeMicroSegments` and `QrCode.makeRmqrSegments` mirror the free
functions.

### `QrCode.decode()`

Decodes a QR Code, Micro QR Code or rMQR symbol back to a plain `Decoded`
object (no wasm memory is retained):

```ts
const decoded = make("HELLO WORLD").decode();
decoded.text;              // "HELLO WORLD"
decoded.eci;               // undefined (last ECI assignment number, if any)
decoded.fnc1;              // undefined ("first" or the Application Indicator)
decoded.structuredAppend;  // undefined ({ index, total, parity } in a sequence)
decoded.segments;          // [{ mode: "alphanumeric", text: "HELLO WORLD" }]
```

A `Segment` has a `mode` (`"numeric"`, `"alphanumeric"`, `"byte"`,
`"kanji"` or `"hanzi"`) and `text`: a `string` for numeric and
alphanumeric segments, or a `Uint8Array` of raw data bytes for byte,
kanji and hanzi segments. The same `Segment` shape is the input type of
`makeSegments` / `makeMicroSegments` / `makeRmqrSegments`.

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
| `decode()`              | decoded payload as a plain `Decoded` object                    |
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
* `src/index.ts` — the TypeScript wrapper (`QrCode`, `make`, `makeMicro`,
  `makeRmqr`, `makeStructured`) that loads `vendor/qr-wasm/qr.cjs` lazily.
* `vendor/qr-wasm/` — the committed wasm build (`qr.cjs`, `qr_bg.wasm`,
  declarations, `BUILT_FROM`).
* `test/` — `node:test` suites: encoding vectors, SVG/PNG projections,
  decoding, rMQR, Structured Append, package metadata.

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
