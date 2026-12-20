import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { make, makeMicro, makeRmqr } from "../src/index.js";
import type { Decoded, Segment } from "../src/index.js";

describe("decode", () => {
  it("decodes a QR Code back to its text and segments", () => {
    const qr = make("HELLO WORLD");
    const decoded: Decoded = qr.decode();
    assert.equal(decoded.text, "HELLO WORLD");
    assert.equal(decoded.eci, undefined);
    assert.equal(decoded.fnc1, undefined);
    assert.equal(decoded.structuredAppend, undefined);
    assert.equal(decoded.segments.length, 1);
    const segment: Segment = decoded.segments[0];
    assert.equal(segment.mode, "alphanumeric");
    assert.equal(segment.text, "HELLO WORLD");
  });

  it("decodes a Micro QR Code", () => {
    const decoded = makeMicro("12345").decode();
    assert.equal(decoded.text, "12345");
    assert.deepEqual(decoded.segments, [{ mode: "numeric", text: "12345" }]);
  });

  it("decodes an rMQR symbol", () => {
    const decoded = makeRmqr("HELLO").decode();
    assert.equal(decoded.text, "HELLO");
    assert.deepEqual(decoded.segments, [{ mode: "alphanumeric", text: "HELLO" }]);
  });

  it("reports the ECI assignment number", () => {
    assert.equal(make("HELLO WORLD", { eci: 26 }).decode().eci, 26);
  });

  it("returns byte segments as raw Uint8Array bytes", () => {
    const segment = make("日本語").decode().segments[0];
    assert.equal(segment.mode, "byte");
    assert.ok(segment.text instanceof Uint8Array);
    assert.deepEqual(Array.from(segment.text), Array.from(new TextEncoder().encode("日本語")));
  });

  it("keeps the decoded data after the symbol is freed", () => {
    const qr = make("HELLO WORLD");
    const decoded = qr.decode();
    qr.free();
    assert.equal(decoded.text, "HELLO WORLD");
  });
});

describe("FNC1", () => {
  it("applies FNC1 in first position", () => {
    const decoded = make("HELLO WORLD", { fnc1: "first" }).decode();
    assert.equal(decoded.fnc1, "first");
    assert.equal(decoded.text, "HELLO WORLD");
  });

  it("applies FNC1 in second position with a two-digit Application Indicator", () => {
    const decoded = make("https://example.org", { fnc1: "12" }).decode();
    assert.equal(decoded.fnc1, "12");
    assert.equal(decoded.text, "12https://example.org");
  });

  it("applies FNC1 in second position with a letter Application Indicator", () => {
    const decoded = make("https://example.org", { fnc1: "A" }).decode();
    assert.equal(decoded.fnc1, "A");
    assert.equal(decoded.text, "Ahttps://example.org");
  });

  it("rejects malformed Application Indicators", () => {
    for (const bad of ["5", "123", "ABC"]) {
      assert.throws(() => make("x", { fnc1: bad }), /fnc1 must be/);
    }
  });
});
