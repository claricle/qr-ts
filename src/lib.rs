//! wasm-bindgen bindings for `eikomatrix-qr`: QR Code (ISO/IEC 18004, ISO/IEC 23941)
//! encoding, decoding, matrix access, and SVG / PNG projections for
//! JavaScript and TypeScript.
//!
//! The public TypeScript entry point is the wrapper in `src/index.ts`; this
//! crate is the raw wasm surface it loads.

use eikomatrix_qr::{
    decode, encode_micro_segments, encode_micro_with, encode_rmqr_segments, encode_rmqr_with,
    encode_segments, encode_structured, encode_with, to_png, to_svg, ApplicationIndicator,
    DecodedSegment, EcLevel, EncodeOptions, Error, Fnc1, MicroOptions, ModuleShape, PngOptions,
    QrMatrix, RmqrOptions, RmqrSize, Segment as CoreSegment, SvgOptions, SymbolKind,
};
use js_sys::Array;
use wasm_bindgen::prelude::*;

fn js_error(error: &Error) -> JsError {
    JsError::new(&error.to_string())
}

fn parse_ec_level(level: Option<String>) -> Result<Option<EcLevel>, JsError> {
    match level {
        Some(text) => text
            .parse::<EcLevel>()
            .map(Some)
            .map_err(|error| js_error(&error)),
        None => Ok(None),
    }
}

fn parse_shape(shape: Option<String>) -> Result<ModuleShape, JsError> {
    match shape.as_deref().map(str::to_ascii_lowercase).as_deref() {
        None | Some("square") => Ok(ModuleShape::Square),
        Some("rounded") => Ok(ModuleShape::Rounded),
        Some("dot") => Ok(ModuleShape::Dot),
        Some(other) => Err(JsError::new(&format!(
            "unknown module shape {other:?} (expected square, rounded or dot)"
        ))),
    }
}

fn parse_fnc1(fnc1: Option<String>) -> Result<Option<Fnc1>, JsError> {
    let Some(text) = fnc1 else {
        return Ok(None);
    };
    if text == "first" {
        return Ok(Some(Fnc1::FirstPosition));
    }
    if text.len() == 2 && text.bytes().all(|b| b.is_ascii_digit()) {
        let digits: u8 = text
            .parse()
            .map_err(|_| JsError::new(&format!("invalid fnc1 application indicator {text:?}")))?;
        return Ok(Some(Fnc1::SecondPosition(ApplicationIndicator::Digits(
            digits,
        ))));
    }
    let mut chars = text.chars();
    if let (Some(c), None) = (chars.next(), chars.next()) {
        if c.is_ascii_alphabetic() {
            return Ok(Some(Fnc1::SecondPosition(ApplicationIndicator::Letter(c))));
        }
    }
    Err(JsError::new(&format!(
        "fnc1 must be 'first', a two-digit application indicator (00-99) or a single letter, got {text:?}"
    )))
}

fn parse_rmqr_size(
    size_name: Option<String>,
    size_height: Option<u32>,
    size_width: Option<u32>,
) -> Result<Option<RmqrSize>, JsError> {
    if let Some(name) = size_name {
        return RmqrSize::all()
            .find(|size| size.name().eq_ignore_ascii_case(&name))
            .map(Some)
            .ok_or_else(|| JsError::new(&format!("unknown rMQR size {name:?}")));
    }
    match (size_height, size_width) {
        (None, None) => Ok(None),
        (Some(height), Some(width)) => {
            let (Ok(height), Ok(width)) = (u8::try_from(height), u8::try_from(width)) else {
                return Err(JsError::new(&format!("unknown rMQR size {height}x{width}")));
            };
            RmqrSize::from_dimensions(height, width)
                .map(Some)
                .ok_or_else(|| JsError::new(&format!("unknown rMQR size R{height}x{width}")))
        }
        _ => Err(JsError::new(
            "size must be an rMQR size name or a [height, width] pair",
        )),
    }
}

fn parse_rgba(color: Option<Vec<u8>>, name: &str) -> Result<Option<[u8; 4]>, JsError> {
    match color {
        None => Ok(None),
        Some(bytes) => <[u8; 4]>::try_from(bytes.as_slice())
            .map(Some)
            .map_err(|_| JsError::new(&format!("{name} must be four RGBA bytes"))),
    }
}

fn kind_name(kind: SymbolKind) -> &'static str {
    match kind {
        SymbolKind::Qr => "qr",
        SymbolKind::MicroQr => "micro-qr",
        SymbolKind::Rmqr => "rmqr",
    }
}

/// A QR Code matrix returned by [`make`] or [`makeMicro`].
///
/// The grid is the raw module matrix (row-major, `true` = dark); the quiet
/// zone is metadata that the SVG and PNG projections apply.
#[wasm_bindgen]
pub struct QrSymbol {
    inner: QrMatrix,
}

/// Encode `text` as a QR Code symbol.
///
/// `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` (default `"M"`); `version`
/// (1–40), `mask` (0–7), `eci` and `fnc1` are optional — when omitted, the
/// encoder picks the smallest version that fits, the lowest-penalty mask,
/// and the automatic numeric / alphanumeric / byte mode. `fnc1` is
/// `"first"` for FNC1 in first position, or a two-digit Application
/// Indicator (`"00"`–`"99"`) / single ASCII letter for FNC1 in second
/// position.
#[wasm_bindgen(js_name = "make")]
pub fn make(
    text: &str,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
    eci: Option<u32>,
    fnc1: Option<String>,
) -> Result<QrSymbol, JsError> {
    let options = EncodeOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        version,
        mask,
        eci,
        fnc1: parse_fnc1(fnc1)?,
    };
    encode_with(text, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

/// Encode `text` as a Micro QR Code symbol (M1–M4).
///
/// `error_level` is `"L"`, `"M"`, `"Q"` or `"H"` when the target version
/// supports it (M1 has none); `version` is 1–4 and `mask` is 0–3. When
/// omitted, the smallest version that fits and its best mask are chosen.
#[wasm_bindgen(js_name = "makeMicro")]
pub fn make_micro(
    text: &str,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
) -> Result<QrSymbol, JsError> {
    let options = MicroOptions {
        ec_level: parse_ec_level(error_level)?,
        version,
        mask,
    };
    encode_micro_with(text, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

/// Encode `text` as an rMQR symbol (ISO/IEC 23941).
///
/// `error_level` is `"M"` (default) or `"H"`. The size is given either as a
/// name (`size_name`, e.g. `"R7x43"`) or as `size_height`/`size_width` in
/// modules; when omitted the smallest-area size that fits is chosen.
/// `eci` and `fnc1` work as for [`make`].
#[wasm_bindgen(js_name = "makeRmqr")]
pub fn make_rmqr(
    text: &str,
    error_level: Option<String>,
    size_name: Option<String>,
    size_height: Option<u32>,
    size_width: Option<u32>,
    eci: Option<u32>,
    fnc1: Option<String>,
) -> Result<QrSymbol, JsError> {
    let options = RmqrOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        size: parse_rmqr_size(size_name, size_height, size_width)?,
        eci,
        fnc1: parse_fnc1(fnc1)?,
    };
    encode_rmqr_with(text, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

/// Encode `text` as a Structured Append sequence of `symbols` QR Codes.
///
/// `symbols` is the number of symbols in the sequence (1–16); the text is
/// split evenly across them and each symbol carries its Structured Append
/// header. The remaining options are as for [`make`].
#[wasm_bindgen(js_name = "makeStructured")]
pub fn make_structured(
    text: &str,
    symbols: u32,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
    eci: Option<u32>,
    fnc1: Option<String>,
) -> Result<Vec<QrSymbol>, JsError> {
    let symbols = u8::try_from(symbols)
        .map_err(|_| JsError::new(&format!("invalid structured append symbol count {symbols}")))?;
    let options = EncodeOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        version,
        mask,
        eci,
        fnc1: parse_fnc1(fnc1)?,
    };
    encode_structured(text, symbols, &options)
        .map(|matrices| {
            matrices
                .into_iter()
                .map(|inner| QrSymbol { inner })
                .collect()
        })
        .map_err(|error| js_error(&error))
}

/// Encode an explicit list of [`Segment`] objects as a QR Code symbol.
///
/// No automatic mode selection takes place: each segment is encoded in its
/// own mode. The options are as for [`make`].
#[wasm_bindgen(js_name = "makeSegments")]
pub fn make_segments(
    segments: Vec<Segment>,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
    eci: Option<u32>,
    fnc1: Option<String>,
) -> Result<QrSymbol, JsError> {
    let options = EncodeOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        version,
        mask,
        eci,
        fnc1: parse_fnc1(fnc1)?,
    };
    let segments: Vec<CoreSegment> = segments
        .into_iter()
        .map(|segment| segment.segment)
        .collect();
    encode_segments(&segments, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

/// Encode an explicit list of [`Segment`] objects as a Micro QR Code symbol
/// (M1–M4). The options are as for [`make_micro`].
#[wasm_bindgen(js_name = "makeMicroSegments")]
pub fn make_micro_segments(
    segments: Vec<Segment>,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
) -> Result<QrSymbol, JsError> {
    let options = MicroOptions {
        ec_level: parse_ec_level(error_level)?,
        version,
        mask,
    };
    let segments: Vec<CoreSegment> = segments
        .into_iter()
        .map(|segment| segment.segment)
        .collect();
    encode_micro_segments(&segments, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

/// Encode an explicit list of [`Segment`] objects as an rMQR symbol. The
/// size is given as a name or as `size_height`/`size_width`, as for
/// [`make_rmqr`]; the other options are as for [`make_rmqr`].
#[wasm_bindgen(js_name = "makeRmqrSegments")]
pub fn make_rmqr_segments(
    segments: Vec<Segment>,
    error_level: Option<String>,
    size_name: Option<String>,
    size_height: Option<u32>,
    size_width: Option<u32>,
    eci: Option<u32>,
    fnc1: Option<String>,
) -> Result<QrSymbol, JsError> {
    let options = RmqrOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        size: parse_rmqr_size(size_name, size_height, size_width)?,
        eci,
        fnc1: parse_fnc1(fnc1)?,
    };
    let segments: Vec<CoreSegment> = segments
        .into_iter()
        .map(|segment| segment.segment)
        .collect();
    encode_rmqr_segments(&segments, &options)
        .map(|inner| QrSymbol { inner })
        .map_err(|error| js_error(&error))
}

#[wasm_bindgen]
impl QrSymbol {
    /// Symbol family: `"qr"`, `"micro-qr"` or `"rmqr"`.
    pub fn kind(&self) -> String {
        kind_name(self.inner.kind()).to_string()
    }

    /// Symbol version (1–40 for QR Code; 1–4 for Micro QR).
    pub fn version(&self) -> u8 {
        self.inner.version()
    }

    /// Module grid width in modules (excluding the quiet zone).
    pub fn width(&self) -> u32 {
        self.inner.width() as u32
    }

    /// Module grid height in modules (excluding the quiet zone).
    pub fn height(&self) -> u32 {
        self.inner.height() as u32
    }

    /// Data mask pattern number.
    pub fn mask(&self) -> u8 {
        self.inner.mask()
    }

    /// Error-correction level (`"L"`, `"M"`, `"Q"`, `"H"`), or `undefined`
    /// for Micro QR M1, which has none.
    #[wasm_bindgen(js_name = "errorLevel")]
    pub fn error_level(&self) -> Option<String> {
        self.inner.ec_level().map(|level| level.to_string())
    }

    /// Quiet zone width in modules (4 for QR Code; 2 for Micro QR).
    #[wasm_bindgen(js_name = "quietZone")]
    pub fn quiet_zone(&self) -> u8 {
        self.inner.quiet_zone()
    }

    /// Whether the module at `(row, column)` is dark; `undefined` when the
    /// index is out of bounds.
    pub fn module(&self, row: u32, column: u32) -> Option<bool> {
        self.inner.module(row as usize, column as usize)
    }

    /// Whether the module at `(row, column)` is dark; out-of-bounds reads are
    /// light (`false`).
    #[wasm_bindgen(js_name = "isDark")]
    pub fn is_dark(&self, row: u32, column: u32) -> bool {
        self.inner.is_dark(row as usize, column as usize)
    }

    /// The module grid as an array of boolean rows, `matrix[row][column]`.
    pub fn matrix(&self) -> JsValue {
        let rows = Array::new_with_length(self.inner.height() as u32);
        for (r, row) in self.inner.rows().enumerate() {
            let cells = Array::new_with_length(row.len() as u32);
            for (c, &dark) in row.iter().enumerate() {
                cells.set(c as u32, JsValue::from_bool(dark));
            }
            rows.set(r as u32, cells.into());
        }
        rows.into()
    }

    /// The raw module grid in row-major order, `1` = dark, `0` = light.
    pub fn modules(&self) -> Vec<u8> {
        self.inner
            .modules()
            .iter()
            .map(|&dark| u8::from(dark))
            .collect()
    }

    /// Compact ASCII rendering: `#` dark, `.` light, one line per row.
    #[wasm_bindgen(js_name = "toAscii")]
    pub fn to_ascii(&self) -> String {
        self.inner.to_ascii()
    }

    /// Render the matrix as an SVG document.
    ///
    /// `size_mm` is the output width in millimetres (default 32); `border`
    /// is the quiet zone in modules (default: the symbol's quiet zone);
    /// `dark` and `light` are CSS colours (default `#000000` / `#ffffff`);
    /// `shape` is `"square"` (default), `"rounded"` or `"dot"`.
    pub fn svg(
        &self,
        size_mm: Option<f64>,
        border: Option<u32>,
        dark: Option<String>,
        light: Option<String>,
        shape: Option<String>,
    ) -> Result<String, JsError> {
        let options = SvgOptions {
            size_mm: size_mm.unwrap_or(32.0),
            border: border.map(|value| value as usize),
            dark: dark.unwrap_or_else(|| "#000000".to_string()),
            light: light.unwrap_or_else(|| "#ffffff".to_string()),
            shape: parse_shape(shape)?,
        };
        Ok(to_svg(&self.inner, &options))
    }

    /// Render the matrix as an RGBA PNG image.
    ///
    /// `scale` is pixels per module (default 4); `border` is the quiet zone
    /// in modules (default: the symbol's quiet zone); `dark` and `light` are
    /// four RGBA bytes each (default opaque black / opaque white).
    pub fn png(
        &self,
        scale: Option<u32>,
        border: Option<u32>,
        dark: Option<Vec<u8>>,
        light: Option<Vec<u8>>,
    ) -> Result<Vec<u8>, JsError> {
        let mut options = PngOptions::default();
        if let Some(scale) = scale {
            options.scale = scale;
        }
        if let Some(border) = border {
            options.border = Some(border as usize);
        }
        if let Some(dark) = parse_rgba(dark, "dark")? {
            options.dark = dark;
        }
        if let Some(light) = parse_rgba(light, "light")? {
            options.light = light;
        }
        Ok(to_png(&self.inner, &options))
    }

    /// Decode this symbol back to its payload.
    ///
    /// Returns a [`Decoded`] with the transmitted text, the decoded data
    /// segments, the ECI assignment number and FNC1 mode (if any), and the
    /// Structured Append header (if any).
    pub fn decode(&self) -> Result<Decoded, JsError> {
        decode(&self.inner)
            .map(Decoded::from_decoded)
            .map_err(|error| JsError::new(&error.to_string()))
    }
}

/// The Structured Append header of a decoded symbol.
#[wasm_bindgen]
#[derive(Clone)]
pub struct StructuredAppend {
    index: u8,
    total: u8,
    parity: u8,
}

#[wasm_bindgen]
impl StructuredAppend {
    /// Zero-based position of this symbol in the sequence.
    pub fn index(&self) -> u8 {
        self.index
    }

    /// Total number of symbols in the sequence.
    pub fn total(&self) -> u8 {
        self.total
    }

    /// XOR parity of all bytes of the complete message.
    pub fn parity(&self) -> u8 {
        self.parity
    }
}

/// A data segment: the typed input for [`make_segments`],
/// [`make_micro_segments`] and [`make_rmqr_segments`], and the element type
/// of [`Decoded::segments`].
#[wasm_bindgen]
#[derive(Clone)]
pub struct Segment {
    segment: CoreSegment,
}

fn core_segment(segment: &DecodedSegment) -> CoreSegment {
    match segment {
        DecodedSegment::Numeric(text) => CoreSegment::Numeric(text.clone()),
        DecodedSegment::Alphanumeric(text) => CoreSegment::Alphanumeric(text.clone()),
        DecodedSegment::Byte(bytes) => CoreSegment::Byte(bytes.clone()),
        DecodedSegment::Kanji(bytes) => CoreSegment::Kanji(bytes.clone()),
        DecodedSegment::Hanzi(bytes) => CoreSegment::Hanzi(bytes.clone()),
    }
}

#[wasm_bindgen]
impl Segment {
    /// `Segment.numeric(text)` — a numeric-mode segment (characters 0-9).
    pub fn numeric(text: &str) -> Segment {
        Segment {
            segment: CoreSegment::Numeric(text.to_string()),
        }
    }

    /// `Segment.alphanumeric(text)` — an alphanumeric-mode segment.
    pub fn alphanumeric(text: &str) -> Segment {
        Segment {
            segment: CoreSegment::Alphanumeric(text.to_string()),
        }
    }

    /// `Segment.byte(bytes)` — a byte-mode segment from raw bytes.
    pub fn byte(bytes: Vec<u8>) -> Segment {
        Segment {
            segment: CoreSegment::Byte(bytes),
        }
    }

    /// `Segment.kanji(bytes)` — a Kanji-mode segment carrying Shift JIS
    /// double-byte pairs.
    pub fn kanji(bytes: Vec<u8>) -> Segment {
        Segment {
            segment: CoreSegment::Kanji(bytes),
        }
    }

    /// `Segment.hanzi(bytes)` — a Hanzi-mode segment carrying GB 2312
    /// double-byte pairs.
    pub fn hanzi(bytes: Vec<u8>) -> Segment {
        Segment {
            segment: CoreSegment::Hanzi(bytes),
        }
    }

    /// Segment mode: `"numeric"`, `"alphanumeric"`, `"byte"`, `"kanji"` or
    /// `"hanzi"`.
    pub fn mode(&self) -> String {
        match &self.segment {
            CoreSegment::Numeric(_) => "numeric",
            CoreSegment::Alphanumeric(_) => "alphanumeric",
            CoreSegment::Byte(_) => "byte",
            CoreSegment::Kanji(_) => "kanji",
            CoreSegment::Hanzi(_) => "hanzi",
        }
        .to_string()
    }

    /// Segment content: a string for numeric and alphanumeric segments, or
    /// the raw data bytes (`Uint8Array`) for byte, kanji and hanzi segments.
    pub fn text(&self) -> JsValue {
        match &self.segment {
            CoreSegment::Numeric(text) | CoreSegment::Alphanumeric(text) => JsValue::from_str(text),
            CoreSegment::Byte(bytes) | CoreSegment::Kanji(bytes) | CoreSegment::Hanzi(bytes) => {
                js_sys::Uint8Array::from(bytes.as_slice()).into()
            }
        }
    }

    /// The segment content as a `Uint8Array` of the raw bytes, for every mode.
    pub fn bytes(&self) -> Vec<u8> {
        match &self.segment {
            CoreSegment::Numeric(text) | CoreSegment::Alphanumeric(text) => {
                text.as_bytes().to_vec()
            }
            CoreSegment::Byte(bytes) | CoreSegment::Kanji(bytes) | CoreSegment::Hanzi(bytes) => {
                bytes.clone()
            }
        }
    }
}

/// The decoded payload of a symbol, returned by [`QrSymbol::decode`].
#[wasm_bindgen]
pub struct Decoded {
    text: String,
    segments: Vec<DecodedSegment>,
    eci: Option<u32>,
    fnc1: Option<String>,
    structured_append: Option<StructuredAppend>,
}

impl Decoded {
    fn from_decoded(decoded: eikomatrix_qr::Decoded) -> Self {
        let fnc1 = decoded.fnc1.map(|fnc1| match fnc1 {
            Fnc1::FirstPosition => "first".to_string(),
            Fnc1::SecondPosition(indicator) => indicator.to_string(),
        });
        Self {
            text: decoded.text,
            segments: decoded.segments,
            eci: decoded.eci,
            fnc1,
            structured_append: decoded.structured_append.map(|header| StructuredAppend {
                index: header.index,
                total: header.total,
                parity: header.parity,
            }),
        }
    }
}

#[wasm_bindgen]
impl Decoded {
    /// The transmitted text.
    pub fn text(&self) -> String {
        self.text.clone()
    }

    /// The decoded data segments in stream order.
    pub fn segments(&self) -> Vec<Segment> {
        self.segments
            .iter()
            .map(|segment| Segment {
                segment: core_segment(segment),
            })
            .collect()
    }

    /// The last ECI assignment number encountered, if any.
    pub fn eci(&self) -> Option<u32> {
        self.eci
    }

    /// `"first"` for FNC1 in first position, or the Application Indicator
    /// string for FNC1 in second position; `undefined` when the symbol has
    /// no FNC1.
    pub fn fnc1(&self) -> Option<String> {
        self.fnc1.clone()
    }

    /// The Structured Append header when this is a Structured Append symbol,
    /// else `undefined`.
    #[wasm_bindgen(js_name = "structuredAppend")]
    pub fn structured_append(&self) -> Option<StructuredAppend> {
        self.structured_append.clone()
    }
}
