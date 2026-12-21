//! TypeScript wrapper around the eikomatrix-qr wasm engine: QR Code
//! (ISO/IEC 18004, ISO/IEC 23941) encoding and decoding, matrix access,
//! and SVG / PNG projections.
//!
//! The wasm build lives in `vendor/qr-wasm/` (wasm-bindgen nodejs target,
//! built from the eikomatrix-qr crate version — see `BUILT_FROM`). This module
//! loads it lazily and exposes the camelCase package API: `make`,
//! `makeMicro`, `makeRmqr`, `makeStructured`, and the `QrCode` matrix
//! handle (including `QrCode.decode()`).

import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Error-correction level: Low, Medium, Quartile or High. */
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

/** Error-correction level accepted by rMQR symbols. */
export type RmqrErrorCorrectionLevel = "M" | "H";

/** Symbol family of a generated matrix. */
export type SymbolKind = "qr" | "micro-qr" | "rmqr";

/** Module shape drawn by the SVG projection. */
export type ModuleShape = "square" | "rounded" | "dot";

/** An RGBA colour: four channel values in 0..255. */
export type Rgba = readonly [number, number, number, number];

/** The 32 rMQR symbol size names (height × width in modules). */
export type RmqrSizeName =
  | "R7x43"
  | "R7x59"
  | "R7x77"
  | "R7x99"
  | "R7x139"
  | "R9x43"
  | "R9x59"
  | "R9x77"
  | "R9x99"
  | "R9x139"
  | "R11x27"
  | "R11x43"
  | "R11x59"
  | "R11x77"
  | "R11x99"
  | "R11x139"
  | "R13x27"
  | "R13x43"
  | "R13x59"
  | "R13x77"
  | "R13x99"
  | "R13x139"
  | "R15x43"
  | "R15x59"
  | "R15x77"
  | "R15x99"
  | "R15x139"
  | "R17x43"
  | "R17x59"
  | "R17x77"
  | "R17x99"
  | "R17x139";

/** Decoded segment mode. */
export type SegmentMode = "numeric" | "alphanumeric" | "byte" | "kanji" | "hanzi";

/** One data segment: a decoded segment, or a typed input for the segment encoders. */
export interface Segment {
  /** Segment mode. */
  readonly mode: SegmentMode;
  /**
   * Segment content: a string for numeric and alphanumeric segments, or
   * the raw data bytes for byte, kanji and hanzi segments.
   */
  readonly text: string | Uint8Array;
}

/** Byte content accepted by the binary-mode segment constructors. */
export type SegmentBytes = string | Uint8Array | readonly number[];

function segmentBytes(data: SegmentBytes, name: string): Uint8Array {
  if (typeof data === "string") return new TextEncoder().encode(data);
  if (data instanceof Uint8Array) return data;
  const bytes = new Uint8Array(data.length);
  for (let index = 0; index < data.length; index++) {
    const value = data[index];
    if (!Number.isInteger(value) || value < 0 || value > 255) {
      throw new RangeError(`${name} must contain integers in 0..255`);
    }
    bytes[index] = value;
  }
  return bytes;
}

/**
 * Typed segment constructors for {@link makeSegments},
 * {@link makeMicroSegments} and {@link makeRmqrSegments}. Each returns a
 * plain {@link Segment} value.
 */
export const Segment = {
  /** A numeric-mode segment (characters 0-9). */
  numeric(text: string): Segment {
    return { mode: "numeric", text };
  },
  /** An alphanumeric-mode segment. */
  alphanumeric(text: string): Segment {
    return { mode: "alphanumeric", text };
  },
  /** A byte-mode segment from raw bytes (a string is encoded as UTF-8). */
  byte(data: SegmentBytes): Segment {
    return { mode: "byte", text: segmentBytes(data, "byte") };
  },
  /** A Kanji-mode segment carrying Shift JIS double-byte pairs. */
  kanji(data: SegmentBytes): Segment {
    return { mode: "kanji", text: segmentBytes(data, "kanji") };
  },
  /** A Hanzi-mode segment carrying GB 2312 double-byte pairs. */
  hanzi(data: SegmentBytes): Segment {
    return { mode: "hanzi", text: segmentBytes(data, "hanzi") };
  },
} as const;

/** The Structured Append header of a decoded symbol. */
export interface StructuredAppend {
  /** Zero-based position of this symbol in the sequence. */
  readonly index: number;
  /** Total number of symbols in the sequence. */
  readonly total: number;
  /** XOR parity of all bytes of the complete message. */
  readonly parity: number;
}

/** The decoded payload of a symbol, returned by {@link QrCode.decode}. */
export interface Decoded {
  /** The transmitted text. */
  readonly text: string;
  /** The decoded data segments in stream order. */
  readonly segments: readonly Segment[];
  /** The last ECI assignment number encountered, if any. */
  readonly eci: number | undefined;
  /**
   * `"first"` for FNC1 in first position, or the Application Indicator
   * string for FNC1 in second position; `undefined` when there is no FNC1.
   */
  readonly fnc1: string | undefined;
  /**
   * The Structured Append header when this is a Structured Append symbol,
   * else `undefined`.
   */
  readonly structuredAppend: StructuredAppend | undefined;
}

/** Options for {@link make}. */
export interface MakeOptions {
  /** Error-correction level (default `"M"`). */
  error?: ErrorCorrectionLevel;
  /** Fixed symbol version 1–40 (default: the smallest version that fits). */
  version?: number;
  /** Fixed data mask 0–7 (default: the lowest-penalty mask). */
  mask?: number;
  /** ECI assignment number to signal the character set. */
  eci?: number;
  /**
   * FNC1 mode: `"first"` for FNC1 in first position, or a two-digit
   * Application Indicator (`"00"`–`"99"`) / single ASCII letter for FNC1
   * in second position.
   */
  fnc1?: string;
}

/** Options for {@link makeRmqr}. */
export interface MakeRmqrOptions {
  /** Error-correction level: `"M"` (default) or `"H"`. */
  error?: RmqrErrorCorrectionLevel;
  /**
   * Fixed size: an rMQR size name such as `"R7x43"` (case-insensitive) or
   * a `[height, width]` pair in modules; default: the smallest-area size
   * that fits.
   */
  size?: RmqrSizeName | (string & {}) | readonly [number, number];
  /** ECI assignment number to signal the character set. */
  eci?: number;
  /** FNC1 mode, as for {@link MakeOptions.fnc1}. */
  fnc1?: string;
}

/** Options for {@link makeStructured}. */
export type MakeStructuredOptions = MakeOptions;

/** Options for {@link makeMicro}. */
export interface MakeMicroOptions {
  /** Error-correction level (M1 has none; M2–M3 accept L/M; M4 accepts L/M/Q). */
  error?: ErrorCorrectionLevel;
  /** Fixed Micro QR version 1–4 (M1–M4); default: the smallest that fits. */
  version?: number;
  /** Fixed data mask 0–3; default: the highest-scoring mask. */
  mask?: number;
}

/** Options for {@link QrCode.svg}. */
export interface SvgOptions {
  /** Output width in millimetres (default 32). */
  sizeMm?: number;
  /** Quiet zone in modules (default: the symbol's quiet zone, 4 for QR). */
  border?: number;
  /** Foreground (dark module) CSS colour (default `"#000000"`). */
  dark?: string;
  /** Background (light module) CSS colour (default `"#ffffff"`). */
  light?: string;
  /** Module shape (default `"square"`). */
  shape?: ModuleShape;
}

/** Options for {@link QrCode.png}. */
export interface PngOptions {
  /** Pixels per module (default 4). */
  scale?: number;
  /** Quiet zone in modules (default: the symbol's quiet zone, 4 for QR). */
  border?: number;
  /** Foreground RGBA colour (default opaque black, `[0, 0, 0, 255]`). */
  dark?: Rgba;
  /** Background RGBA colour (default opaque white, `[255, 255, 255, 255]`). */
  light?: Rgba;
}

// The vendored wasm glue is CommonJS and lives outside the compiled tree,
// so resolve it against the package root at runtime. Loading is deferred
// to the first `make` call: importing this module costs nothing.
interface WasmSegment {
  mode(): string;
  text(): unknown;
  bytes(): Uint8Array;
  free(): void;
}

interface WasmSegmentConstructors {
  numeric(text: string): WasmSegment;
  alphanumeric(text: string): WasmSegment;
  byte(bytes: Uint8Array): WasmSegment;
  kanji(bytes: Uint8Array): WasmSegment;
  hanzi(bytes: Uint8Array): WasmSegment;
}

interface WasmStructuredAppend {
  index(): number;
  total(): number;
  parity(): number;
  free(): void;
}

interface WasmDecoded {
  text(): string;
  segments(): WasmSegment[];
  eci(): number | undefined;
  fnc1(): string | undefined;
  structuredAppend(): WasmStructuredAppend | undefined;
  free(): void;
}

interface WasmQrSymbol {
  kind(): string;
  version(): number;
  width(): number;
  height(): number;
  mask(): number;
  errorLevel(): string | undefined;
  quietZone(): number;
  module(row: number, column: number): boolean | undefined;
  isDark(row: number, column: number): boolean;
  matrix(): boolean[][];
  modules(): Uint8Array;
  toAscii(): string;
  svg(
    sizeMm?: number,
    border?: number,
    dark?: string,
    light?: string,
    shape?: string,
  ): string;
  png(
    scale?: number,
    border?: number,
    dark?: Uint8Array,
    light?: Uint8Array,
  ): Uint8Array;
  decode(): WasmDecoded;
  free(): void;
}

interface WasmModule {
  make(
    text: string,
    errorLevel?: string,
    version?: number,
    mask?: number,
    eci?: number,
    fnc1?: string,
  ): WasmQrSymbol;
  makeMicro(
    text: string,
    errorLevel?: string,
    version?: number,
    mask?: number,
  ): WasmQrSymbol;
  makeRmqr(
    text: string,
    errorLevel?: string,
    sizeName?: string,
    sizeHeight?: number,
    sizeWidth?: number,
    eci?: number,
    fnc1?: string,
  ): WasmQrSymbol;
  makeStructured(
    text: string,
    symbols: number,
    errorLevel?: string,
    version?: number,
    mask?: number,
    eci?: number,
    fnc1?: string,
  ): WasmQrSymbol[];
  Segment: WasmSegmentConstructors;
  makeSegments(
    segments: WasmSegment[],
    errorLevel?: string,
    version?: number,
    mask?: number,
    eci?: number,
    fnc1?: string,
  ): WasmQrSymbol;
  makeMicroSegments(
    segments: WasmSegment[],
    errorLevel?: string,
    version?: number,
    mask?: number,
  ): WasmQrSymbol;
  makeRmqrSegments(
    segments: WasmSegment[],
    errorLevel?: string,
    sizeName?: string,
    sizeHeight?: number,
    sizeWidth?: number,
    eci?: number,
    fnc1?: string,
  ): WasmQrSymbol;
}

/** Walk up from this module to the package root (which holds package.json). */
const packageRoot = (() => {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (; !existsSync(join(dir, "package.json")); dir = dirname(dir)) {
    if (dir === dirname(dir)) throw new Error("package.json not found above the qr module");
  }
  return dir;
})();

const require = createRequire(import.meta.url);
let wasmModule: WasmModule | null = null;

function wasm(): WasmModule {
  if (wasmModule === null) {
    wasmModule = require(join(packageRoot, "vendor", "qr-wasm", "qr.cjs")) as WasmModule;
  }
  return wasmModule;
}

function rgba(color: Rgba | undefined, name: string): Uint8Array | undefined {
  if (color === undefined) return undefined;
  if (
    color.length !== 4 ||
    color.some((channel) => !Number.isInteger(channel) || channel < 0 || channel > 255)
  ) {
    throw new RangeError(`${name} must be four RGBA channel values in 0..255`);
  }
  return Uint8Array.from(color);
}

function textBytes(text: string | Uint8Array): Uint8Array {
  return typeof text === "string" ? new TextEncoder().encode(text) : text;
}

function toWasmSegment(segment: Segment): WasmSegment {
  if (segment === null || typeof segment !== "object") {
    throw new TypeError("segments must be Segment values");
  }
  const api = wasm().Segment;
  switch (segment.mode) {
    case "numeric":
      return api.numeric(segment.text as string);
    case "alphanumeric":
      return api.alphanumeric(segment.text as string);
    case "byte":
      return api.byte(textBytes(segment.text));
    case "kanji":
      return api.kanji(textBytes(segment.text));
    case "hanzi":
      return api.hanzi(textBytes(segment.text));
    default: {
      const mode: never = segment.mode;
      throw new TypeError(`unknown segment mode ${String(mode)}`);
    }
  }
}

function withWasmSegments<T>(segments: readonly Segment[], run: (wasmSegments: WasmSegment[]) => T): T {
  // Passing wasm Segment values to an exported function transfers their
  // ownership to Rust (the glue destroys the JS handles), so the caller
  // must not free them afterwards.
  return run(segments.map(toWasmSegment));
}

/**
 * A QR Code matrix: the encoded symbol plus its SVG and PNG projections.
 *
 * Build one with {@link make}, {@link makeMicro}, {@link makeRmqr} or
 * {@link makeStructured}. The module grid is the raw matrix (row-major,
 * `true` = dark); the quiet zone is metadata that the projections apply.
 */
export class QrCode {
  private readonly inner: WasmQrSymbol;

  private constructor(inner: WasmQrSymbol) {
    this.inner = inner;
  }

  /**
   * Encode `text` as a QR Code symbol (same as the free {@link make}
   * function).
   *
   * @throws when the data does not fit the requested version, an option is
   * out of range, or the error-correction level is unknown.
   */
  static make(text: string, options: MakeOptions = {}): QrCode {
    return new QrCode(
      wasm().make(
        text,
        options.error,
        options.version,
        options.mask,
        options.eci,
        options.fnc1,
      ),
    );
  }

  /**
   * Encode `text` as a Micro QR Code symbol (same as the free
   * {@link makeMicro} function).
   *
   * @throws when the data does not fit, the version / mask is out of range,
   * or the error-correction level is unavailable for the requested version.
   */
  static makeMicro(text: string, options: MakeMicroOptions = {}): QrCode {
    return new QrCode(
      wasm().makeMicro(text, options.error, options.version, options.mask),
    );
  }

  /**
   * Encode `text` as an rMQR symbol (same as the free {@link makeRmqr}
   * function).
   *
   * @throws when the data does not fit, the size is unknown, or the
   * error-correction level is not `"M"` / `"H"`.
   */
  static makeRmqr(text: string, options: MakeRmqrOptions = {}): QrCode {
    let sizeName: string | undefined;
    let sizeHeight: number | undefined;
    let sizeWidth: number | undefined;
    const size = options.size;
    if (typeof size === "string") {
      sizeName = size;
    } else if (size !== undefined) {
      [sizeHeight, sizeWidth] = size;
    }
    return new QrCode(
      wasm().makeRmqr(
        text,
        options.error,
        sizeName,
        sizeHeight,
        sizeWidth,
        options.eci,
        options.fnc1,
      ),
    );
  }

  /**
   * Encode `text` as a Structured Append sequence of `symbols` QR Codes
   * (same as the free {@link makeStructured} function).
   *
   * @throws when `symbols` is outside 1–16, the data does not fit, or an
   * option is invalid.
   */
  static makeStructured(
    text: string,
    symbols: number,
    options: MakeStructuredOptions = {},
  ): QrCode[] {
    return wasm()
      .makeStructured(
        text,
        symbols,
        options.error,
        options.version,
        options.mask,
        options.eci,
        options.fnc1,
      )
      .map((inner) => new QrCode(inner));
  }

  /**
   * Encode an explicit list of {@link Segment} values as a QR Code symbol
   * (same as the free {@link makeSegments} function).
   *
   * @throws when the data does not fit, an option is out of range, or a
   * segment's content does not fit its mode.
   */
  static makeSegments(segments: readonly Segment[], options: MakeOptions = {}): QrCode {
    return withWasmSegments(
      segments,
      (wasmSegments) =>
        new QrCode(
          wasm().makeSegments(
            wasmSegments,
            options.error,
            options.version,
            options.mask,
            options.eci,
            options.fnc1,
          ),
        ),
    );
  }

  /**
   * Encode an explicit list of {@link Segment} values as a Micro QR Code
   * symbol (same as the free {@link makeMicroSegments} function).
   */
  static makeMicroSegments(segments: readonly Segment[], options: MakeMicroOptions = {}): QrCode {
    return withWasmSegments(
      segments,
      (wasmSegments) =>
        new QrCode(
          wasm().makeMicroSegments(
            wasmSegments,
            options.error,
            options.version,
            options.mask,
          ),
        ),
    );
  }

  /**
   * Encode an explicit list of {@link Segment} values as an rMQR symbol
   * (same as the free {@link makeRmqrSegments} function).
   */
  static makeRmqrSegments(segments: readonly Segment[], options: MakeRmqrOptions = {}): QrCode {
    let sizeName: string | undefined;
    let sizeHeight: number | undefined;
    let sizeWidth: number | undefined;
    const size = options.size;
    if (typeof size === "string") {
      sizeName = size;
    } else if (size !== undefined) {
      [sizeHeight, sizeWidth] = size;
    }
    return withWasmSegments(
      segments,
      (wasmSegments) =>
        new QrCode(
          wasm().makeRmqrSegments(
            wasmSegments,
            options.error,
            sizeName,
            sizeHeight,
            sizeWidth,
            options.eci,
            options.fnc1,
          ),
        ),
    );
  }

  /** Symbol family: `"qr"`, `"micro-qr"` or `"rmqr"`. */
  get kind(): SymbolKind {
    return this.inner.kind() as SymbolKind;
  }

  /** Symbol version (1–40 for QR Code; 1–4 for Micro QR; indicator 0–31 for rMQR). */
  get version(): number {
    return this.inner.version();
  }

  /** Module grid width in modules (excluding the quiet zone). */
  get width(): number {
    return this.inner.width();
  }

  /** Module grid height in modules (excluding the quiet zone). */
  get height(): number {
    return this.inner.height();
  }

  /** Data mask pattern number. */
  get mask(): number {
    return this.inner.mask();
  }

  /** Error-correction level, or `null` for Micro QR M1 (which has none). */
  get errorLevel(): ErrorCorrectionLevel | null {
    const level = this.inner.errorLevel();
    return level === undefined ? null : (level as ErrorCorrectionLevel);
  }

  /** Quiet zone width in modules (4 for QR Code; 2 for Micro QR). */
  get quietZone(): number {
    return this.inner.quietZone();
  }

  /**
   * The module grid as a fresh 2D boolean array: `matrix[row][column]`,
   * `true` = dark.
   */
  get matrix(): boolean[][] {
    return this.inner.matrix();
  }

  /** The raw module grid in row-major order as a fresh 0/1 byte array. */
  get modules(): Uint8Array {
    return this.inner.modules();
  }

  /** Whether `(row, column)` is dark, or `undefined` when out of bounds. */
  module(row: number, column: number): boolean | undefined {
    return this.inner.module(row, column);
  }

  /** Whether `(row, column)` is dark; out-of-bounds reads are light (`false`). */
  isDark(row: number, column: number): boolean {
    return this.inner.isDark(row, column);
  }

  /** Compact ASCII rendering: `#` dark, `.` light, one line per row. */
  toAscii(): string {
    return this.inner.toAscii();
  }

  /** Render the matrix as an SVG document. */
  svg(options: SvgOptions = {}): string {
    return this.inner.svg(
      options.sizeMm,
      options.border,
      options.dark,
      options.light,
      options.shape,
    );
  }

  /** Render the matrix as an RGBA PNG image. */
  png(options: PngOptions = {}): Uint8Array {
    return this.inner.png(
      options.scale,
      options.border,
      rgba(options.dark, "dark"),
      rgba(options.light, "light"),
    );
  }

  /**
   * Decode this symbol back to its payload.
   *
   * Returns a plain {@link Decoded} object: the transmitted text, the
   * decoded segments, the ECI assignment number and FNC1 mode (if any),
   * and the Structured Append header (if any). The returned object owns
   * no wasm memory.
   */
  decode(): Decoded {
    const decoded = this.inner.decode();
    try {
      const segments = decoded.segments().map((segment): Segment => {
        try {
          return {
            mode: segment.mode() as SegmentMode,
            text: segment.text() as string | Uint8Array,
          };
        } finally {
          segment.free();
        }
      });
      const header = decoded.structuredAppend();
      let structuredAppend: StructuredAppend | undefined;
      if (header !== undefined) {
        structuredAppend = {
          index: header.index(),
          total: header.total(),
          parity: header.parity(),
        };
        header.free();
      }
      return {
        text: decoded.text(),
        segments,
        eci: decoded.eci(),
        fnc1: decoded.fnc1(),
        structuredAppend,
      };
    } finally {
      decoded.free();
    }
  }

  /** Release the wasm memory backing this matrix. */
  free(): void {
    this.inner.free();
  }
}

/**
 * Encode `text` as a QR Code symbol.
 *
 * @throws when the data does not fit the requested version, an option is
 * out of range, or the error-correction level is unknown.
 */
export function make(text: string, options: MakeOptions = {}): QrCode {
  return QrCode.make(text, options);
}

/**
 * Encode `text` as a Micro QR Code symbol (M1–M4).
 *
 * @throws when the data does not fit, the version / mask is out of range,
 * or the error-correction level is unavailable for the requested version.
 */
export function makeMicro(text: string, options: MakeMicroOptions = {}): QrCode {
  return QrCode.makeMicro(text, options);
}

/**
 * Encode `text` as an rMQR symbol (ISO/IEC 23941).
 *
 * @throws when the data does not fit, the size is unknown, or the
 * error-correction level is not `"M"` / `"H"`.
 */
export function makeRmqr(text: string, options: MakeRmqrOptions = {}): QrCode {
  return QrCode.makeRmqr(text, options);
}

/**
 * Encode `text` as a Structured Append sequence of `symbols` QR Codes
 * (1–16): the text is split evenly across the symbols and each carries
 * its Structured Append header.
 *
 * @throws when `symbols` is outside 1–16, the data does not fit, or an
 * option is invalid.
 */
export function makeStructured(
  text: string,
  symbols: number,
  options: MakeStructuredOptions = {},
): QrCode[] {
  return QrCode.makeStructured(text, symbols, options);
}

/**
 * Encode an explicit list of {@link Segment} values as a QR Code symbol:
 * each segment is encoded in its own mode, without automatic mode selection.
 *
 * @throws when the data does not fit, an option is out of range, or a
 * segment's content does not fit its mode.
 */
export function makeSegments(segments: readonly Segment[], options: MakeOptions = {}): QrCode {
  return QrCode.makeSegments(segments, options);
}

/**
 * Encode an explicit list of {@link Segment} values as a Micro QR Code
 * symbol (M1–M4).
 */
export function makeMicroSegments(
  segments: readonly Segment[],
  options: MakeMicroOptions = {},
): QrCode {
  return QrCode.makeMicroSegments(segments, options);
}

/**
 * Encode an explicit list of {@link Segment} values as an rMQR symbol
 * (ISO/IEC 23941).
 */
export function makeRmqrSegments(
  segments: readonly Segment[],
  options: MakeRmqrOptions = {},
): QrCode {
  return QrCode.makeRmqrSegments(segments, options);
}
