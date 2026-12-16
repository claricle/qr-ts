/* tslint:disable */
/* eslint-disable */

/**
 * A QR Code matrix returned by [`make`] or [`makeMicro`].
 *
 * The grid is the raw module matrix (row-major, `true` = dark); the quiet
 * zone is metadata that the SVG and PNG projections apply.
 */
export class QrSymbol {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Error-correction level (`"L"`, `"M"`, `"Q"`, `"H"`), or `undefined`
     * for Micro QR M1, which has none.
     */
    errorLevel(): string | undefined;
    /**
     * Module grid height in modules (excluding the quiet zone).
     */
    height(): number;
    /**
     * Whether the module at `(row, column)` is dark; out-of-bounds reads are
     * light (`false`).
     */
    isDark(row: number, column: number): boolean;
    /**
     * Symbol family: `"qr"`, `"micro-qr"` or `"rmqr"`.
     */
    kind(): string;
    /**
     * Data mask pattern number.
     */
    mask(): number;
    /**
     * The module grid as an array of boolean rows, `matrix[row][column]`.
     */
    matrix(): any;
    /**
     * Whether the module at `(row, column)` is dark; `undefined` when the
     * index is out of bounds.
     */
    module(row: number, column: number): boolean | undefined;
    /**
     * The raw module grid in row-major order, `1` = dark, `0` = light.
     */
    modules(): Uint8Array;
    /**
     * Render the matrix as an RGBA PNG image.
     *
     * `scale` is pixels per module (default 4); `border` is the quiet zone
     * in modules (default: the symbol's quiet zone); `dark` and `light` are
     * four RGBA bytes each (default opaque black / opaque white).
     */
    png(scale?: number | null, border?: number | null, dark?: Uint8Array | number[] | null, light?: Uint8Array | number[] | null): Uint8Array;
    /**
     * Quiet zone width in modules (4 for QR Code; 2 for Micro QR).
     */
    quietZone(): number;
    /**
     * Render the matrix as an SVG document.
     *
     * `size_mm` is the output width in millimetres (default 32); `border`
     * is the quiet zone in modules (default: the symbol's quiet zone);
     * `dark` and `light` are CSS colours (default `#000000` / `#ffffff`);
     * `shape` is `"square"` (default), `"rounded"` or `"dot"`.
     */
    svg(size_mm?: number | null, border?: number | null, dark?: string | null, light?: string | null, shape?: string | null): string;
    /**
     * Compact ASCII rendering: `#` dark, `.` light, one line per row.
     */
    toAscii(): string;
    /**
     * Symbol version (1–40 for QR Code; 1–4 for Micro QR).
     */
    version(): number;
    /**
     * Module grid width in modules (excluding the quiet zone).
     */
    width(): number;
}

/**
 * Encode `text` as a QR Code symbol.
 *
 * `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` (default `"M"`); `version`
 * (1–40), `mask` (0–7) and `eci` are optional — when omitted, the encoder
 * picks the smallest version that fits, the lowest-penalty mask, and the
 * automatic numeric / alphanumeric / byte mode.
 */
export function make(text: string, error_level?: string | null, version?: number | null, mask?: number | null, eci?: number | null): QrSymbol;

/**
 * Encode `text` as a Micro QR Code symbol (M1–M4).
 *
 * `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` when the target version
 * supports it (M1 has none); `version` is 1–4 and `mask` is 0–3. When
 * omitted, the smallest version that fits and its best mask are chosen.
 */
export function makeMicro(text: string, error_level?: string | null, version?: number | null, mask?: number | null): QrSymbol;
