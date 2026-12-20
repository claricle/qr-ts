/* tslint:disable */
/* eslint-disable */

/**
 * The decoded payload of a symbol, returned by [`QrSymbol::decode`].
 */
export class Decoded {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The last ECI assignment number encountered, if any.
     */
    eci(): number | undefined;
    /**
     * `"first"` for FNC1 in first position, or the Application Indicator
     * string for FNC1 in second position; `undefined` when the symbol has
     * no FNC1.
     */
    fnc1(): string | undefined;
    /**
     * The decoded data segments in stream order.
     */
    segments(): Segment[];
    /**
     * The Structured Append header when this is a Structured Append symbol,
     * else `undefined`.
     */
    structuredAppend(): StructuredAppend | undefined;
    /**
     * The transmitted text.
     */
    text(): string;
}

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
     * Decode this symbol back to its payload.
     *
     * Returns a [`Decoded`] with the transmitted text, the decoded data
     * segments, the ECI assignment number and FNC1 mode (if any), and the
     * Structured Append header (if any).
     */
    decode(): Decoded;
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
 * A data segment: the typed input for [`make_segments`],
 * [`make_micro_segments`] and [`make_rmqr_segments`], and the element type
 * of [`Decoded::segments`].
 */
export class Segment {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `Segment.alphanumeric(text)` — an alphanumeric-mode segment.
     */
    static alphanumeric(text: string): Segment;
    /**
     * `Segment.byte(bytes)` — a byte-mode segment from raw bytes.
     */
    static byte(bytes: Uint8Array | number[]): Segment;
    /**
     * The segment content as a `Uint8Array` of the raw bytes, for every mode.
     */
    bytes(): Uint8Array;
    /**
     * `Segment.hanzi(bytes)` — a Hanzi-mode segment carrying GB 2312
     * double-byte pairs.
     */
    static hanzi(bytes: Uint8Array | number[]): Segment;
    /**
     * `Segment.kanji(bytes)` — a Kanji-mode segment carrying Shift JIS
     * double-byte pairs.
     */
    static kanji(bytes: Uint8Array | number[]): Segment;
    /**
     * Segment mode: `"numeric"`, `"alphanumeric"`, `"byte"`, `"kanji"` or
     * `"hanzi"`.
     */
    mode(): string;
    /**
     * `Segment.numeric(text)` — a numeric-mode segment (characters 0-9).
     */
    static numeric(text: string): Segment;
    /**
     * Segment content: a string for numeric and alphanumeric segments, or
     * the raw data bytes (`Uint8Array`) for byte, kanji and hanzi segments.
     */
    text(): any;
}

/**
 * The Structured Append header of a decoded symbol.
 */
export class StructuredAppend {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Zero-based position of this symbol in the sequence.
     */
    index(): number;
    /**
     * XOR parity of all bytes of the complete message.
     */
    parity(): number;
    /**
     * Total number of symbols in the sequence.
     */
    total(): number;
}

/**
 * Encode `text` as a QR Code symbol.
 *
 * `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` (default `"M"`); `version`
 * (1–40), `mask` (0–7), `eci` and `fnc1` are optional — when omitted, the
 * encoder picks the smallest version that fits, the lowest-penalty mask,
 * and the automatic numeric / alphanumeric / byte mode. `fnc1` is
 * `"first"` for FNC1 in first position, or a two-digit Application
 * Indicator (`"00"`–`"99"`) / single ASCII letter for FNC1 in second
 * position.
 */
export function make(text: string, error_level?: string | null, version?: number | null, mask?: number | null, eci?: number | null, fnc1?: string | null): QrSymbol;

/**
 * Encode `text` as a Micro QR Code symbol (M1–M4).
 *
 * `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` when the target version
 * supports it (M1 has none); `version` is 1–4 and `mask` is 0–3. When
 * omitted, the smallest version that fits and its best mask are chosen.
 */
export function makeMicro(text: string, error_level?: string | null, version?: number | null, mask?: number | null): QrSymbol;

/**
 * Encode an explicit list of [`Segment`] objects as a Micro QR Code symbol
 * (M1–M4). The options are as for [`make_micro`].
 */
export function makeMicroSegments(segments: Segment[], error_level?: string | null, version?: number | null, mask?: number | null): QrSymbol;

/**
 * Encode `text` as an rMQR symbol (ISO/IEC 23941).
 *
 * `error_level` is `"M"` (default) or `"H"`. The size is given either as a
 * name (`size_name`, e.g. `"R7x43"`) or as `size_height`/`size_width` in
 * modules; when omitted the smallest-area size that fits is chosen.
 * `eci` and `fnc1` work as for [`make`].
 */
export function makeRmqr(text: string, error_level?: string | null, size_name?: string | null, size_height?: number | null, size_width?: number | null, eci?: number | null, fnc1?: string | null): QrSymbol;

/**
 * Encode an explicit list of [`Segment`] objects as an rMQR symbol. The
 * size is given as a name or as `size_height`/`size_width`, as for
 * [`make_rmqr`]; the other options are as for [`make_rmqr`].
 */
export function makeRmqrSegments(segments: Segment[], error_level?: string | null, size_name?: string | null, size_height?: number | null, size_width?: number | null, eci?: number | null, fnc1?: string | null): QrSymbol;

/**
 * Encode an explicit list of [`Segment`] objects as a QR Code symbol.
 *
 * No automatic mode selection takes place: each segment is encoded in its
 * own mode. The options are as for [`make`].
 */
export function makeSegments(segments: Segment[], error_level?: string | null, version?: number | null, mask?: number | null, eci?: number | null, fnc1?: string | null): QrSymbol;

/**
 * Encode `text` as a Structured Append sequence of `symbols` QR Codes.
 *
 * `symbols` is the number of symbols in the sequence (1–16); the text is
 * split evenly across them and each symbol carries its Structured Append
 * header. The remaining options are as for [`make`].
 */
export function makeStructured(text: string, symbols: number, error_level?: string | null, version?: number | null, mask?: number | null, eci?: number | null, fnc1?: string | null): QrSymbol[];
