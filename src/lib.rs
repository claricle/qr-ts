//! wasm-bindgen bindings for `qr-core`: QR Code (ISO/IEC 18004) encoding,
//! matrix access, and SVG / PNG projections for JavaScript and TypeScript.
//!
//! The public TypeScript entry point is the wrapper in `src/index.ts`; this
//! crate is the raw wasm surface it loads.

use js_sys::Array;
use qr_core::{
    encode_micro_with, encode_with, to_png, to_svg, EcLevel, EncodeOptions, Error, MicroOptions,
    ModuleShape, PngOptions, QrMatrix, SvgOptions, SymbolKind,
};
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
/// (1–40), `mask` (0–7) and `eci` are optional — when omitted, the encoder
/// picks the smallest version that fits, the lowest-penalty mask, and the
/// automatic numeric / alphanumeric / byte mode.
#[wasm_bindgen(js_name = "make")]
pub fn make(
    text: &str,
    error_level: Option<String>,
    version: Option<u8>,
    mask: Option<u8>,
    eci: Option<u32>,
) -> Result<QrSymbol, JsError> {
    let options = EncodeOptions {
        ec_level: parse_ec_level(error_level)?.unwrap_or(EcLevel::M),
        version,
        mask,
        eci,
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
}
