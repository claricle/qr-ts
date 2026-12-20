import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeStructured, QrCode } from "../src/index.js";

describe("makeStructured", () => {
  it("splits the text across the requested number of symbols", () => {
    const codes = makeStructured("HELLO WORLD", 2);
    assert.equal(codes.length, 2);
    assert.ok(codes.every((code) => code instanceof QrCode));
    assert.deepEqual(
      codes.map((code) => code.kind),
      ["qr", "qr"],
    );
    assert.deepEqual(
      codes.map((code) => code.decode().text),
      ["HELLO ", "WORLD"],
    );
  });

  it("carries the Structured Append header in every symbol", () => {
    const headers = makeStructured("HELLO WORLD", 2).map(
      (code) => code.decode().structuredAppend,
    );
    assert.deepEqual(
      headers.map((header) => header?.index),
      [0, 1],
    );
    assert.deepEqual(
      headers.map((header) => header?.total),
      [2, 2],
    );
    assert.deepEqual(
      headers.map((header) => header?.parity),
      [32, 32],
    );
  });

  it("accepts a single symbol", () => {
    const codes = makeStructured("HELLO", 1);
    assert.equal(codes.length, 1);
    const decoded = codes[0].decode();
    assert.equal(decoded.text, "HELLO");
    assert.equal(decoded.structuredAppend?.total, 1);
  });

  it("honors the encoding options", () => {
    const codes = makeStructured("HELLO WORLD", 2, { error: "H", eci: 26 });
    assert.equal(codes[0].errorLevel, "H");
    assert.equal(codes[0].decode().eci, 26);
  });

  it("rejects a symbol count outside 1..16", () => {
    assert.throws(() => makeStructured("x", 0), /symbol count 0 is outside 1\.\.=16/);
    assert.throws(() => makeStructured("x", 17), /symbol count 17 is outside 1\.\.=16/);
  });

  it("rejects data that does not fit the fixed version", () => {
    assert.throws(
      () => makeStructured("A".repeat(100), 2, { version: 1 }),
      /does not fit/,
    );
  });

  it("is also available as QrCode.makeStructured", () => {
    assert.equal(QrCode.makeStructured("HELLO", 1).length, 1);
  });
});
