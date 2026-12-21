import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { make, makeMicro, QrCode } from "../src/index.js";
import type { ErrorCorrectionLevel, ModuleShape, Rgba } from "../src/index.js";

// eikomatrix-qr reference dump:
//   qr_dump --ec M --mask 0 "HELLO WORLD"
// (ASCII: `#` dark, `.` light, one line per module row.)
const HELLO_WORLD_MASK0 = [
  "#######...#.#.#######",
  "#.....#.###...#.....#",
  "#.###.#...#.#.#.###.#",
  "#.###.#...#.#.#.###.#",
  "#.###.#.#.###.#.###.#",
  "#.....#..###..#.....#",
  "#######.#.#.#.#######",
  ".....................",
  "#.#.#.#..#..#...#..#.",
  ".####...#..#....#...#",
  "...#######.#..#.##...",
  "####.#.##..###.#.###.",
  ".#..####.#.#..###.#.#",
  "........#.#...#...#.#",
  "#######.....#..#.##..",
  "#.....#..##...##.#...",
  "#.###.#.##..#.#######",
  "#.###.#...##.#.#...#.",
  "#.###.#.####.###.#..#",
  "#.....#....###...#.##",
  "#######.##.#.###....#",
].join("\n") + "\n";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

interface PngChunk {
  type: string;
  data: Uint8Array;
}

interface DecodedPng {
  width: number;
  height: number;
  bitDepth: number;
  colorType: number;
  chunks: PngChunk[];
  /** RGBA pixel at `(x, y)` (all scanlines use filter type 0). */
  pixel(x: number, y: number): number[];
}

function decodePng(bytes: Uint8Array): DecodedPng {
  assert.deepEqual(Array.from(bytes.subarray(0, 8)), PNG_SIGNATURE);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: PngChunk[] = [];
  let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const data = bytes.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, data });
    offset += 12 + length;
  }
  assert.equal(offset, bytes.length);
  assert.equal(chunks[chunks.length - 1]?.type, "IEND");

  const ihdr = chunks.find((chunk) => chunk.type === "IHDR");
  assert.ok(ihdr, "PNG must carry an IHDR chunk");
  const header = new DataView(ihdr.data.buffer, ihdr.data.byteOffset, ihdr.data.byteLength);
  const width = header.getUint32(0);
  const height = header.getUint32(4);
  const bitDepth = header.getUint8(8);
  const colorType = header.getUint8(9);

  const idat = chunks.filter((chunk) => chunk.type === "IDAT").map((chunk) => chunk.data);
  const scanlines = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  assert.equal(scanlines.length, (stride + 1) * height);

  return {
    width,
    height,
    bitDepth,
    colorType,
    chunks,
    pixel(x: number, y: number): number[] {
      const rowStart = y * (stride + 1);
      assert.equal(scanlines[rowStart], 0, "expected filter type 0 (None)");
      const start = rowStart + 1 + x * 4;
      return Array.from(scanlines.subarray(start, start + 4));
    },
  };
}

describe("make", () => {
  it("encodes HELLO WORLD with the defaults: version 1, EC M, 21x21", () => {
    const qr = make("HELLO WORLD");
    assert.ok(qr instanceof QrCode);
    assert.equal(qr.kind, "qr");
    assert.equal(qr.version, 1);
    assert.equal(qr.width, 21);
    assert.equal(qr.height, 21);
    assert.equal(qr.errorLevel, "M");
    assert.equal(qr.quietZone, 4);
    assert.ok(Number.isInteger(qr.mask) && qr.mask >= 0 && qr.mask <= 7);

    const matrix = qr.matrix;
    assert.equal(matrix.length, 21);
    for (const row of matrix) {
      assert.equal(row.length, 21);
      for (const cell of row) assert.equal(typeof cell, "boolean");
    }

    const modules = qr.modules;
    assert.ok(modules instanceof Uint8Array);
    assert.equal(modules.length, 21 * 21);
    for (let i = 0; i < modules.length; i++) {
      const expected = matrix[Math.floor(i / 21)][i % 21] ? 1 : 0;
      assert.equal(modules[i], expected);
    }
    qr.free();
  });

  it("forced mask 0 matches the eikomatrix-qr reference dump (HELLO WORLD, EC M)", () => {
    const qr = make("HELLO WORLD", { error: "M", mask: 0 });
    assert.equal(qr.mask, 0);
    assert.equal(qr.toAscii(), HELLO_WORLD_MASK0);

    const lines = HELLO_WORLD_MASK0.trimEnd().split("\n");
    const matrix = qr.matrix;
    for (let row = 0; row < 21; row++) {
      assert.equal(lines[row].length, 21);
      for (let col = 0; col < 21; col++) {
        const dark = lines[row][col] === "#";
        assert.equal(matrix[row][col], dark, `matrix[${row}][${col}]`);
        assert.equal(qr.module(row, col), dark, `module(${row}, ${col})`);
        assert.equal(qr.isDark(row, col), dark, `isDark(${row}, ${col})`);
      }
    }
    assert.equal(qr.module(21, 0), undefined);
    assert.equal(qr.module(0, 21), undefined);
    assert.equal(qr.isDark(21, 0), false);
  });

  it("honors explicit version, error level and mask", () => {
    const qr = make("HELLO WORLD", { error: "H", version: 5, mask: 3 });
    assert.equal(qr.version, 5);
    assert.equal(qr.width, 37);
    assert.equal(qr.height, 37);
    assert.equal(qr.errorLevel, "H");
    assert.equal(qr.mask, 3);
  });

  it("accepts lowercase error levels", () => {
    const qr = make("HELLO WORLD", { error: "q" as ErrorCorrectionLevel });
    assert.equal(qr.errorLevel, "Q");
  });

  it("signals an ECI assignment number", () => {
    const qr = make("HELLO WORLD", { eci: 26 });
    assert.equal(qr.version, 1);
    assert.equal(qr.errorLevel, "M");
  });

  it("rejects invalid options and overlong data", () => {
    assert.throws(() => make("HELLO WORLD", { version: 0 }), /invalid version 0/);
    assert.throws(() => make("HELLO WORLD", { version: 41 }), /invalid version 41/);
    assert.throws(() => make("HELLO WORLD", { mask: 8 }), /invalid mask 8/);
    assert.throws(
      () => make("HELLO WORLD", { error: "X" as ErrorCorrectionLevel }),
      /error correction level/,
    );
    assert.throws(
      () => make("HELLO WORLD", { eci: 1_000_000 }),
      /invalid ECI assignment number 1000000/,
    );
    assert.throws(() => make("x".repeat(100), { version: 1 }), /does not fit/);
  });
});

describe("svg", () => {
  it("renders a default square SVG with the quiet zone", () => {
    const qr = make("HELLO WORLD", { mask: 0 });
    const svg = qr.svg();
    assert.ok(svg.startsWith("<svg"));
    assert.ok(svg.trimEnd().endsWith("</svg>"));
    // viewBox is in module units: 21 modules + 2 * 4-module quiet zone.
    assert.match(svg, /viewBox="0 0 29 29"/);
    assert.match(svg, /width="32mm"/);
    assert.match(svg, /<rect width="29" height="29" fill="#ffffff"\/>/);
    assert.match(svg, /<path fill="#000000" d="M\d+ \d+h1v1h-1z/);
  });

  it("honors size, border, colours and shape", () => {
    const qr = make("HELLO WORLD", { mask: 0 });

    const dotted = qr.svg({
      sizeMm: 10,
      border: 0,
      dark: "red",
      light: "blue",
      shape: "dot",
    });
    assert.match(dotted, /width="10mm"/);
    assert.match(dotted, /viewBox="0 0 21 21"/);
    assert.match(dotted, /<rect width="21" height="21" fill="blue"\/>/);
    assert.match(dotted, /<circle cx="[0-9.]+" cy="[0-9.]+" r="0.45" fill="red"\/>/);
    assert.doesNotMatch(dotted, /<path/);

    const rounded = qr.svg({ shape: "rounded" });
    assert.match(
      rounded,
      /<rect x="\d+" y="\d+" width="1" height="1" rx="0.2" fill="#000000"\/>/,
    );

    const square = qr.svg({ shape: "square" });
    assert.match(square, /<path fill="#000000"/);

    assert.throws(() => qr.svg({ shape: "hex" as ModuleShape }), /unknown module shape/);
  });
});

describe("png", () => {
  it("renders a default RGBA PNG with the quiet zone", () => {
    const qr = make("HELLO WORLD", { mask: 0 });
    const png = qr.png();
    assert.ok(png instanceof Uint8Array);
    const decoded = decodePng(png);
    assert.equal(decoded.width, (21 + 2 * 4) * 4);
    assert.equal(decoded.height, (21 + 2 * 4) * 4);
    assert.equal(decoded.bitDepth, 8);
    assert.equal(decoded.colorType, 6); // RGBA
    // The quiet zone is light; the first finder module (at the border) is dark.
    assert.deepEqual(decoded.pixel(0, 0), [255, 255, 255, 255]);
    assert.deepEqual(decoded.pixel(4 * 4, 4 * 4), [0, 0, 0, 255]);
    assert.deepEqual(decoded.pixel(4 * 4 + 7 * 4, 4 * 4), [255, 255, 255, 255]);
  });

  it("honors scale, border and colours", () => {
    const qr = make("HELLO WORLD", { mask: 0 });
    const png = qr.png({
      scale: 2,
      border: 0,
      dark: [255, 0, 0, 255],
      light: [0, 0, 255, 255],
    });
    const decoded = decodePng(png);
    assert.equal(decoded.width, 21 * 2);
    assert.equal(decoded.height, 21 * 2);
    assert.deepEqual(decoded.pixel(0, 0), [255, 0, 0, 255]); // finder corner: dark
    assert.deepEqual(decoded.pixel(7 * 2, 0), [0, 0, 255, 255]); // (0, 7): light
  });

  it("rejects malformed colours", () => {
    const qr = make("HELLO WORLD");
    assert.throws(() => qr.png({ dark: [1, 2, 3] as unknown as Rgba }), /RGBA/);
    assert.throws(() => qr.png({ light: [0, 0, 0, 256] as unknown as Rgba }), /RGBA/);
  });
});

describe("makeMicro", () => {
  it("encodes a Micro QR at M1 when the data fits", () => {
    const qr = makeMicro("12345");
    assert.equal(qr.kind, "micro-qr");
    assert.equal(qr.version, 1);
    assert.equal(qr.width, 11);
    assert.equal(qr.height, 11);
    assert.equal(qr.errorLevel, null);
    assert.equal(qr.quietZone, 2);
    assert.ok(Number.isInteger(qr.mask) && qr.mask >= 0 && qr.mask <= 3);
    assert.equal(qr.matrix.length, 11);
    assert.equal(qr.modules.length, 121);

    // Quiet zone is 2 modules: 11 + 2 * 2 = 15.
    assert.match(qr.svg(), /viewBox="0 0 15 15"/);
    const decoded = decodePng(qr.png());
    assert.equal(decoded.width, 15 * 4);
    assert.equal(decoded.height, 15 * 4);
  });

  it("honors version, error level and mask", () => {
    const qr = makeMicro("12345", { version: 2, error: "L", mask: 1 });
    assert.equal(qr.version, 2);
    assert.equal(qr.width, 13);
    assert.equal(qr.errorLevel, "L");
    assert.equal(qr.mask, 1);
  });

  it("rejects invalid options and overlong data", () => {
    assert.throws(() => makeMicro("1", { version: 5 }), /invalid version 5/);
    assert.throws(() => makeMicro("1", { mask: 4 }), /invalid mask 4/);
    assert.throws(
      () => makeMicro("1", { version: 1, error: "L" }),
      /not available for Micro QR M1/,
    );
    assert.throws(() => makeMicro("1234567", { version: 1 }), /does not fit/);
  });
});
