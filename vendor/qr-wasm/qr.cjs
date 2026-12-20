/* @ts-self-types="./qr.d.ts" */

/**
 * The decoded payload of a symbol, returned by [`QrSymbol::decode`].
 */
class Decoded {
    static __wrap(ptr) {
        const obj = Object.create(Decoded.prototype);
        obj.__wbg_ptr = ptr;
        DecodedFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        DecodedFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_decoded_free(ptr, 0);
    }
    /**
     * The last ECI assignment number encountered, if any.
     * @returns {number | undefined}
     */
    eci() {
        const ret = wasm.decoded_eci(this.__wbg_ptr);
        return ret === Number.MAX_SAFE_INTEGER ? undefined : ret;
    }
    /**
     * `"first"` for FNC1 in first position, or the Application Indicator
     * string for FNC1 in second position; `undefined` when the symbol has
     * no FNC1.
     * @returns {string | undefined}
     */
    fnc1() {
        const ret = wasm.decoded_fnc1(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * The decoded data segments in stream order.
     * @returns {Segment[]}
     */
    segments() {
        const ret = wasm.decoded_segments(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The Structured Append header when this is a Structured Append symbol,
     * else `undefined`.
     * @returns {StructuredAppend | undefined}
     */
    structuredAppend() {
        const ret = wasm.decoded_structuredAppend(this.__wbg_ptr);
        return ret === 0 ? undefined : StructuredAppend.__wrap(ret);
    }
    /**
     * The transmitted text.
     * @returns {string}
     */
    text() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.decoded_text(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
}
if (Symbol.dispose) Decoded.prototype[Symbol.dispose] = Decoded.prototype.free;
exports.Decoded = Decoded;

/**
 * A QR Code matrix returned by [`make`] or [`makeMicro`].
 *
 * The grid is the raw module matrix (row-major, `true` = dark); the quiet
 * zone is metadata that the SVG and PNG projections apply.
 */
class QrSymbol {
    static __wrap(ptr) {
        const obj = Object.create(QrSymbol.prototype);
        obj.__wbg_ptr = ptr;
        QrSymbolFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        QrSymbolFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_qrsymbol_free(ptr, 0);
    }
    /**
     * Decode this symbol back to its payload.
     *
     * Returns a [`Decoded`] with the transmitted text, the decoded data
     * segments, the ECI assignment number and FNC1 mode (if any), and the
     * Structured Append header (if any).
     * @returns {Decoded}
     */
    decode() {
        const ret = wasm.qrsymbol_decode(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return Decoded.__wrap(ret[0]);
    }
    /**
     * Error-correction level (`"L"`, `"M"`, `"Q"`, `"H"`), or `undefined`
     * for Micro QR M1, which has none.
     * @returns {string | undefined}
     */
    errorLevel() {
        const ret = wasm.qrsymbol_errorLevel(this.__wbg_ptr);
        let v1;
        if (ret[0] !== 0) {
            v1 = getStringFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        }
        return v1;
    }
    /**
     * Module grid height in modules (excluding the quiet zone).
     * @returns {number}
     */
    height() {
        const ret = wasm.qrsymbol_height(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Whether the module at `(row, column)` is dark; out-of-bounds reads are
     * light (`false`).
     * @param {number} row
     * @param {number} column
     * @returns {boolean}
     */
    isDark(row, column) {
        const ret = wasm.qrsymbol_isDark(this.__wbg_ptr, row, column);
        return ret !== 0;
    }
    /**
     * Symbol family: `"qr"`, `"micro-qr"` or `"rmqr"`.
     * @returns {string}
     */
    kind() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.qrsymbol_kind(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Data mask pattern number.
     * @returns {number}
     */
    mask() {
        const ret = wasm.qrsymbol_mask(this.__wbg_ptr);
        return ret;
    }
    /**
     * The module grid as an array of boolean rows, `matrix[row][column]`.
     * @returns {any}
     */
    matrix() {
        const ret = wasm.qrsymbol_matrix(this.__wbg_ptr);
        return ret;
    }
    /**
     * Whether the module at `(row, column)` is dark; `undefined` when the
     * index is out of bounds.
     * @param {number} row
     * @param {number} column
     * @returns {boolean | undefined}
     */
    module(row, column) {
        const ret = wasm.qrsymbol_module(this.__wbg_ptr, row, column);
        return ret === 0xFFFFFF ? undefined : ret !== 0;
    }
    /**
     * The raw module grid in row-major order, `1` = dark, `0` = light.
     * @returns {Uint8Array}
     */
    modules() {
        const ret = wasm.qrsymbol_modules(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * Render the matrix as an RGBA PNG image.
     *
     * `scale` is pixels per module (default 4); `border` is the quiet zone
     * in modules (default: the symbol's quiet zone); `dark` and `light` are
     * four RGBA bytes each (default opaque black / opaque white).
     * @param {number | null} [scale]
     * @param {number | null} [border]
     * @param {Uint8Array | number[] | null} [dark]
     * @param {Uint8Array | number[] | null} [light]
     * @returns {Uint8Array}
     */
    png(scale, border, dark, light) {
        const val3 = +(isLikeNone(scale) ? Number.MAX_SAFE_INTEGER : (scale) >>> 0);
        const val4 = +(isLikeNone(border) ? Number.MAX_SAFE_INTEGER : (border) >>> 0);
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = isLikeNone(dark) ? 0 : passArray8ToWasm0(dark, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(light) ? 0 : passArray8ToWasm0(light, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.qrsymbol_png(this.__wbg_ptr, val3, val4, ptr0, len0, ptr1, len1);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v5 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v5;
    }
    /**
     * Quiet zone width in modules (4 for QR Code; 2 for Micro QR).
     * @returns {number}
     */
    quietZone() {
        const ret = wasm.qrsymbol_quietZone(this.__wbg_ptr);
        return ret;
    }
    /**
     * Render the matrix as an SVG document.
     *
     * `size_mm` is the output width in millimetres (default 32); `border`
     * is the quiet zone in modules (default: the symbol's quiet zone);
     * `dark` and `light` are CSS colours (default `#000000` / `#ffffff`);
     * `shape` is `"square"` (default), `"rounded"` or `"dot"`.
     * @param {number | null} [size_mm]
     * @param {number | null} [border]
     * @param {string | null} [dark]
     * @param {string | null} [light]
     * @param {string | null} [shape]
     * @returns {string}
     */
    svg(size_mm, border, dark, light, shape) {
        let deferred7_0;
        let deferred7_1;
        try {
            const val4 = +(isLikeNone(size_mm) ? 0 : size_mm);
            const val5 = +(isLikeNone(border) ? Number.MAX_SAFE_INTEGER : (border) >>> 0);
            let ptr0, len0, ptr1, len1, ptr2, len2;
            try {
                ptr0 = isLikeNone(dark) ? 0 : passStringToWasm0(dark, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                len0 = WASM_VECTOR_LEN;
                ptr1 = isLikeNone(light) ? 0 : passStringToWasm0(light, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                len1 = WASM_VECTOR_LEN;
                ptr2 = isLikeNone(shape) ? 0 : passStringToWasm0(shape, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                len2 = WASM_VECTOR_LEN;
            } catch (e) {
                if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
                if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
                if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
                throw e;
            }
            const ret = wasm.qrsymbol_svg(this.__wbg_ptr, !isLikeNone(size_mm), val4, val5, ptr0, len0, ptr1, len1, ptr2, len2);
            var ptr6 = ret[0];
            var len6 = ret[1];
            if (ret[3]) {
                ptr6 = 0; len6 = 0;
                throw takeFromExternrefTable0(ret[2]);
            }
            deferred7_0 = ptr6;
            deferred7_1 = len6;
            return getStringFromWasm0(ptr6, len6);
        } finally {
            wasm.__wbindgen_free(deferred7_0, deferred7_1, 1);
        }
    }
    /**
     * Compact ASCII rendering: `#` dark, `.` light, one line per row.
     * @returns {string}
     */
    toAscii() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.qrsymbol_toAscii(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Symbol version (1–40 for QR Code; 1–4 for Micro QR).
     * @returns {number}
     */
    version() {
        const ret = wasm.qrsymbol_version(this.__wbg_ptr);
        return ret;
    }
    /**
     * Module grid width in modules (excluding the quiet zone).
     * @returns {number}
     */
    width() {
        const ret = wasm.qrsymbol_width(this.__wbg_ptr);
        return ret >>> 0;
    }
}
if (Symbol.dispose) QrSymbol.prototype[Symbol.dispose] = QrSymbol.prototype.free;
exports.QrSymbol = QrSymbol;

/**
 * A data segment: the typed input for [`make_segments`],
 * [`make_micro_segments`] and [`make_rmqr_segments`], and the element type
 * of [`Decoded::segments`].
 */
class Segment {
    static __wrap(ptr) {
        const obj = Object.create(Segment.prototype);
        obj.__wbg_ptr = ptr;
        SegmentFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    static __unwrap(jsValue) {
        if (!(jsValue instanceof Segment)) {
            return 0;
        }
        return jsValue.__destroy_into_raw();
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SegmentFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_segment_free(ptr, 0);
    }
    /**
     * `Segment.alphanumeric(text)` — an alphanumeric-mode segment.
     * @param {string} text
     * @returns {Segment}
     */
    static alphanumeric(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.segment_alphanumeric(ptr0, len0);
        return Segment.__wrap(ret);
    }
    /**
     * `Segment.byte(bytes)` — a byte-mode segment from raw bytes.
     * @param {Uint8Array | number[]} bytes
     * @returns {Segment}
     */
    static byte(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.segment_byte(ptr0, len0);
        return Segment.__wrap(ret);
    }
    /**
     * The segment content as a `Uint8Array` of the raw bytes, for every mode.
     * @returns {Uint8Array}
     */
    bytes() {
        const ret = wasm.segment_bytes(this.__wbg_ptr);
        var v1 = getArrayU8FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
        return v1;
    }
    /**
     * `Segment.hanzi(bytes)` — a Hanzi-mode segment carrying GB 2312
     * double-byte pairs.
     * @param {Uint8Array | number[]} bytes
     * @returns {Segment}
     */
    static hanzi(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.segment_hanzi(ptr0, len0);
        return Segment.__wrap(ret);
    }
    /**
     * `Segment.kanji(bytes)` — a Kanji-mode segment carrying Shift JIS
     * double-byte pairs.
     * @param {Uint8Array | number[]} bytes
     * @returns {Segment}
     */
    static kanji(bytes) {
        const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.segment_kanji(ptr0, len0);
        return Segment.__wrap(ret);
    }
    /**
     * Segment mode: `"numeric"`, `"alphanumeric"`, `"byte"`, `"kanji"` or
     * `"hanzi"`.
     * @returns {string}
     */
    mode() {
        let deferred1_0;
        let deferred1_1;
        try {
            const ret = wasm.segment_mode(this.__wbg_ptr);
            deferred1_0 = ret[0];
            deferred1_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * `Segment.numeric(text)` — a numeric-mode segment (characters 0-9).
     * @param {string} text
     * @returns {Segment}
     */
    static numeric(text) {
        const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.segment_numeric(ptr0, len0);
        return Segment.__wrap(ret);
    }
    /**
     * Segment content: a string for numeric and alphanumeric segments, or
     * the raw data bytes (`Uint8Array`) for byte, kanji and hanzi segments.
     * @returns {any}
     */
    text() {
        const ret = wasm.segment_text(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) Segment.prototype[Symbol.dispose] = Segment.prototype.free;
exports.Segment = Segment;

/**
 * The Structured Append header of a decoded symbol.
 */
class StructuredAppend {
    static __wrap(ptr) {
        const obj = Object.create(StructuredAppend.prototype);
        obj.__wbg_ptr = ptr;
        StructuredAppendFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        StructuredAppendFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_structuredappend_free(ptr, 0);
    }
    /**
     * Zero-based position of this symbol in the sequence.
     * @returns {number}
     */
    index() {
        const ret = wasm.structuredappend_index(this.__wbg_ptr);
        return ret;
    }
    /**
     * XOR parity of all bytes of the complete message.
     * @returns {number}
     */
    parity() {
        const ret = wasm.structuredappend_parity(this.__wbg_ptr);
        return ret;
    }
    /**
     * Total number of symbols in the sequence.
     * @returns {number}
     */
    total() {
        const ret = wasm.structuredappend_total(this.__wbg_ptr);
        return ret;
    }
}
if (Symbol.dispose) StructuredAppend.prototype[Symbol.dispose] = StructuredAppend.prototype.free;
exports.StructuredAppend = StructuredAppend;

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
 * @param {string} text
 * @param {string | null} [error_level]
 * @param {number | null} [version]
 * @param {number | null} [mask]
 * @param {number | null} [eci]
 * @param {string | null} [fnc1]
 * @returns {QrSymbol}
 */
function make(text, error_level, version, mask, eci, fnc1) {
    const val4 = +(isLikeNone(version) ? 0xFFFFFF : version);
    const val5 = +(isLikeNone(mask) ? 0xFFFFFF : mask);
    const val6 = +(isLikeNone(eci) ? Number.MAX_SAFE_INTEGER : (eci) >>> 0);
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(fnc1) ? 0 : passStringToWasm0(fnc1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.make(ptr0, len0, ptr1, len1, val4, val5, val6, ptr2, len2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.make = make;

/**
 * Encode `text` as a Micro QR Code symbol (M1–M4).
 *
 * `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` when the target version
 * supports it (M1 has none); `version` is 1–4 and `mask` is 0–3. When
 * omitted, the smallest version that fits and its best mask are chosen.
 * @param {string} text
 * @param {string | null} [error_level]
 * @param {number | null} [version]
 * @param {number | null} [mask]
 * @returns {QrSymbol}
 */
function makeMicro(text, error_level, version, mask) {
    const val3 = +(isLikeNone(version) ? 0xFFFFFF : version);
    const val4 = +(isLikeNone(mask) ? 0xFFFFFF : mask);
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.makeMicro(ptr0, len0, ptr1, len1, val3, val4);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.makeMicro = makeMicro;

/**
 * Encode an explicit list of [`Segment`] objects as a Micro QR Code symbol
 * (M1–M4). The options are as for [`make_micro`].
 * @param {Segment[]} segments
 * @param {string | null} [error_level]
 * @param {number | null} [version]
 * @param {number | null} [mask]
 * @returns {QrSymbol}
 */
function makeMicroSegments(segments, error_level, version, mask) {
    const val3 = +(isLikeNone(version) ? 0xFFFFFF : version);
    const val4 = +(isLikeNone(mask) ? 0xFFFFFF : mask);
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArrayJsValueToWasm0(segments, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__externref_drop_slice(ptr0, len0); wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.makeMicroSegments(ptr0, len0, ptr1, len1, val3, val4);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.makeMicroSegments = makeMicroSegments;

/**
 * Encode `text` as an rMQR symbol (ISO/IEC 23941).
 *
 * `error_level` is `"M"` (default) or `"H"`. The size is given either as a
 * name (`size_name`, e.g. `"R7x43"`) or as `size_height`/`size_width` in
 * modules; when omitted the smallest-area size that fits is chosen.
 * `eci` and `fnc1` work as for [`make`].
 * @param {string} text
 * @param {string | null} [error_level]
 * @param {string | null} [size_name]
 * @param {number | null} [size_height]
 * @param {number | null} [size_width]
 * @param {number | null} [eci]
 * @param {string | null} [fnc1]
 * @returns {QrSymbol}
 */
function makeRmqr(text, error_level, size_name, size_height, size_width, eci, fnc1) {
    const val5 = +(isLikeNone(size_height) ? Number.MAX_SAFE_INTEGER : (size_height) >>> 0);
    const val6 = +(isLikeNone(size_width) ? Number.MAX_SAFE_INTEGER : (size_width) >>> 0);
    const val7 = +(isLikeNone(eci) ? Number.MAX_SAFE_INTEGER : (eci) >>> 0);
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(size_name) ? 0 : passStringToWasm0(size_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = isLikeNone(fnc1) ? 0 : passStringToWasm0(fnc1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.makeRmqr(ptr0, len0, ptr1, len1, ptr2, len2, val5, val6, val7, ptr3, len3);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.makeRmqr = makeRmqr;

/**
 * Encode an explicit list of [`Segment`] objects as an rMQR symbol. The
 * size is given as a name or as `size_height`/`size_width`, as for
 * [`make_rmqr`]; the other options are as for [`make_rmqr`].
 * @param {Segment[]} segments
 * @param {string | null} [error_level]
 * @param {string | null} [size_name]
 * @param {number | null} [size_height]
 * @param {number | null} [size_width]
 * @param {number | null} [eci]
 * @param {string | null} [fnc1]
 * @returns {QrSymbol}
 */
function makeRmqrSegments(segments, error_level, size_name, size_height, size_width, eci, fnc1) {
    const val5 = +(isLikeNone(size_height) ? Number.MAX_SAFE_INTEGER : (size_height) >>> 0);
    const val6 = +(isLikeNone(size_width) ? Number.MAX_SAFE_INTEGER : (size_width) >>> 0);
    const val7 = +(isLikeNone(eci) ? Number.MAX_SAFE_INTEGER : (eci) >>> 0);
    let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
    try {
        ptr0 = passArrayJsValueToWasm0(segments, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(size_name) ? 0 : passStringToWasm0(size_name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
        ptr3 = isLikeNone(fnc1) ? 0 : passStringToWasm0(fnc1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len3 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__externref_drop_slice(ptr0, len0); wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.makeRmqrSegments(ptr0, len0, ptr1, len1, ptr2, len2, val5, val6, val7, ptr3, len3);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.makeRmqrSegments = makeRmqrSegments;

/**
 * Encode an explicit list of [`Segment`] objects as a QR Code symbol.
 *
 * No automatic mode selection takes place: each segment is encoded in its
 * own mode. The options are as for [`make`].
 * @param {Segment[]} segments
 * @param {string | null} [error_level]
 * @param {number | null} [version]
 * @param {number | null} [mask]
 * @param {number | null} [eci]
 * @param {string | null} [fnc1]
 * @returns {QrSymbol}
 */
function makeSegments(segments, error_level, version, mask, eci, fnc1) {
    const val4 = +(isLikeNone(version) ? 0xFFFFFF : version);
    const val5 = +(isLikeNone(mask) ? 0xFFFFFF : mask);
    const val6 = +(isLikeNone(eci) ? Number.MAX_SAFE_INTEGER : (eci) >>> 0);
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passArrayJsValueToWasm0(segments, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(fnc1) ? 0 : passStringToWasm0(fnc1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__externref_drop_slice(ptr0, len0); wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
        throw e;
    }
    const ret = wasm.makeSegments(ptr0, len0, ptr1, len1, val4, val5, val6, ptr2, len2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return QrSymbol.__wrap(ret[0]);
}
exports.makeSegments = makeSegments;

/**
 * Encode `text` as a Structured Append sequence of `symbols` QR Codes.
 *
 * `symbols` is the number of symbols in the sequence (1–16); the text is
 * split evenly across them and each symbol carries its Structured Append
 * header. The remaining options are as for [`make`].
 * @param {string} text
 * @param {number} symbols
 * @param {string | null} [error_level]
 * @param {number | null} [version]
 * @param {number | null} [mask]
 * @param {number | null} [eci]
 * @param {string | null} [fnc1]
 * @returns {QrSymbol[]}
 */
function makeStructured(text, symbols, error_level, version, mask, eci, fnc1) {
    const val4 = +symbols;
    const val5 = +(isLikeNone(version) ? 0xFFFFFF : version);
    const val6 = +(isLikeNone(mask) ? 0xFFFFFF : mask);
    const val7 = +(isLikeNone(eci) ? Number.MAX_SAFE_INTEGER : (eci) >>> 0);
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(error_level) ? 0 : passStringToWasm0(error_level, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(fnc1) ? 0 : passStringToWasm0(fnc1, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.makeStructured(ptr0, len0, val4, ptr1, len1, val5, val6, val7, ptr2, len2);
    if (ret[3]) {
        throw takeFromExternrefTable0(ret[2]);
    }
    var v8 = getArrayJsValueFromWasm0(ret[0], ret[1]);
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v8;
}
exports.makeStructured = makeStructured;
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_new_from_slice_b8daf545a41c6aa0: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_with_length_a3dc62dea6e2e158: function(arg0) {
            const ret = new Array(arg0 >>> 0);
            return ret;
        },
        __wbg_qrsymbol_new: function(arg0) {
            const ret = QrSymbol.__wrap(arg0);
            return ret;
        },
        __wbg_segment_new: function(arg0) {
            const ret = Segment.__wrap(arg0);
            return ret;
        },
        __wbg_segment_unwrap: function(arg0) {
            const ret = Segment.__unwrap(arg0);
            return ret;
        },
        __wbg_set_d2d33b52458e984a: function(arg0, arg1, arg2) {
            arg0[arg1 >>> 0] = arg2;
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./qr_bg.js": import0,
    };
}

const DecodedFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_decoded_free(ptr, 1));
const QrSymbolFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_qrsymbol_free(ptr, 1));
const SegmentFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_segment_free(ptr, 1));
const StructuredAppendFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_structuredappend_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    for (let i = 0; i < array.length; i++) {
        const add = addToExternrefTable0(array[i]);
        getDataViewMemory0().setUint32(ptr + 4 * i, add, true);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
function decodeText(bytes) {
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

const wasmPath = `${__dirname}/qr_bg.wasm`;
const wasmBytes = require('fs').readFileSync(wasmPath);
const wasmModule = new WebAssembly.Module(wasmBytes);
let wasmInstance = new WebAssembly.Instance(wasmModule, __wbg_get_imports());
let wasm = wasmInstance.exports;
wasm.__wbindgen_start();
