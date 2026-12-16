//! TypeScript wrapper around the qr-core wasm engine: QR Code
//! (ISO/IEC 18004) encoding, matrix access, and SVG / PNG projections.
//!
//! The wasm build lives in `vendor/qr-wasm/` (wasm-bindgen nodejs target,
//! built from the pinned qr-core revision — see `BUILT_FROM`). This module
//! loads it lazily and exposes the camelCase package API: `make`,
//! `makeMicro`, and the `QrCode` matrix handle.

import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Error-correction level: Low, Medium, Quartile or High. */
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

/** Symbol family of a generated matrix. */
export type SymbolKind = "qr" | "micro-qr" | "rmqr";

/** Module shape drawn by the SVG projection. */
export type ModuleShape = "square" | "rounded" | "dot";

/** An RGBA colour: four channel values in 0..255. */
export type Rgba = readonly [number, number, number, number];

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
}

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
  free(): void;
}

interface WasmModule {
  make(
    text: string,
    errorLevel?: string,
    version?: number,
    mask?: number,
    eci?: number,
  ): WasmQrSymbol;
  makeMicro(
    text: string,
    errorLevel?: string,
    version?: number,
    mask?: number,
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

/**
 * A QR Code matrix: the encoded symbol plus its SVG and PNG projections.
 *
 * Build one with {@link make} or {@link makeMicro}. The module grid is the
 * raw matrix (row-major, `true` = dark); the quiet zone is metadata that
 * the projections apply.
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
      wasm().make(text, options.error, options.version, options.mask, options.eci),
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

  /** Symbol family: `"qr"` for a QR Code, `"micro-qr"` for a Micro QR Code. */
  get kind(): SymbolKind {
    return this.inner.kind() as SymbolKind;
  }

  /** Symbol version (1–40 for QR Code; 1–4 for Micro QR M1–M4). */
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
