import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeRmqr, QrCode } from "../src/index.js";

describe("makeRmqr", () => {
  it("encodes an rMQR symbol in the smallest fitting size", () => {
    const qr = makeRmqr("HELLO");
    assert.ok(qr instanceof QrCode);
    assert.equal(qr.kind, "rmqr");
    assert.equal(qr.width, 27);
    assert.equal(qr.height, 11);
    assert.equal(qr.version, 10);
    assert.equal(qr.errorLevel, "M");
  });

  it("honors a fixed size by name or as [height, width]", () => {
    const byName = makeRmqr("HELLO", { size: "R7x43" });
    const byDims = makeRmqr("HELLO", { size: [7, 43] });
    assert.deepEqual([byName.width, byName.height, byName.version], [43, 7, 0]);
    assert.deepEqual([byDims.width, byDims.height], [43, 7]);
    assert.equal(byDims.toAscii(), byName.toAscii());
  });

  it("accepts a size name case-insensitively", () => {
    assert.equal(makeRmqr("HELLO", { size: "r7x43" }).width, 43);
  });

  it("honors the error correction level", () => {
    assert.equal(makeRmqr("HELLO", { error: "H" }).errorLevel, "H");
    assert.throws(
      () => makeRmqr("HELLO", { error: "L" as unknown as "M" }),
      /rMQR supports error-correction levels M and H only/,
    );
  });

  it("signals an ECI assignment number and FNC1", () => {
    assert.equal(makeRmqr("HELLO", { eci: 26 }).decode().eci, 26);
    assert.equal(makeRmqr("HELLO", { fnc1: "first" }).decode().fnc1, "first");
  });

  it("round-trips through decode()", () => {
    const decoded = makeRmqr("HELLO").decode();
    assert.equal(decoded.text, "HELLO");
    assert.deepEqual(decoded.segments, [{ mode: "alphanumeric", text: "HELLO" }]);
  });

  it("rejects unknown sizes and overlong data", () => {
    assert.throws(() => makeRmqr("HELLO", { size: "R9x10" }), /unknown rMQR size/);
    assert.throws(() => makeRmqr("A".repeat(500)), /does not fit/);
  });

  it("is also available as QrCode.makeRmqr", () => {
    assert.equal(QrCode.makeRmqr("HELLO").kind, "rmqr");
  });
});
