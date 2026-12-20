import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeMicroSegments, makeRmqrSegments, makeSegments, QrCode, Segment } from "../src/index.js";

describe("Segment constructors", () => {
  it("builds typed segment values", () => {
    assert.deepEqual(Segment.numeric("12345"), { mode: "numeric", text: "12345" });
    assert.deepEqual(Segment.alphanumeric("HELLO"), { mode: "alphanumeric", text: "HELLO" });

    const byte = Segment.byte("12345");
    assert.equal(byte.mode, "byte");
    assert.ok(byte.text instanceof Uint8Array);
    assert.deepEqual(Array.from(byte.text), [49, 50, 51, 52, 53]);
  });

  it("accepts Uint8Array and number arrays for the binary modes", () => {
    assert.deepEqual(Array.from(Segment.byte(new Uint8Array([1, 2])).text as Uint8Array), [1, 2]);
    assert.deepEqual(Array.from(Segment.byte([1, 2, 3]).text as Uint8Array), [1, 2, 3]);

    const kanji = Segment.kanji([0x93, 0x5f]);
    assert.equal(kanji.mode, "kanji");
    assert.deepEqual(Array.from(kanji.text as Uint8Array), [0x93, 0x5f]);

    const hanzi = Segment.hanzi(new Uint8Array([0xb5, 0xe3]));
    assert.equal(hanzi.mode, "hanzi");
    assert.deepEqual(Array.from(hanzi.text as Uint8Array), [0xb5, 0xe3]);
  });

  it("rejects out-of-range byte values", () => {
    assert.throws(() => Segment.byte([256]), /integers in 0\.\.255/);
    assert.throws(() => Segment.kanji([-1]), /integers in 0\.\.255/);
  });
});

describe("makeSegments", () => {
  it("encodes the segments in the given modes", () => {
    const decoded = makeSegments([
      Segment.numeric("12345"),
      Segment.alphanumeric("HELLO"),
    ]).decode();
    assert.equal(decoded.text, "12345HELLO");
    assert.deepEqual(
      decoded.segments.map((segment) => segment.mode),
      ["numeric", "alphanumeric"],
    );
  });

  it("forces a byte segment on numeric-looking text", () => {
    const decoded = makeSegments([Segment.byte("12345")]).decode();
    assert.equal(decoded.segments.length, 1);
    assert.equal(decoded.segments[0].mode, "byte");
    assert.ok(decoded.segments[0].text instanceof Uint8Array);
    assert.deepEqual(Array.from(decoded.segments[0].text as Uint8Array), [49, 50, 51, 52, 53]);
  });

  it("encodes Kanji and Hanzi reference vectors", () => {
    const kanji = makeSegments([Segment.kanji([0x93, 0x5f])], { version: 1, mask: 0 });
    assert.equal(kanji.toAscii().split("\n")[0], "#######..###..#######");
    const segment = kanji.decode().segments[0];
    assert.equal(segment.mode, "kanji");
    assert.deepEqual(Array.from(segment.text as Uint8Array), [0x93, 0x5f]);

    const hanzi = makeSegments([Segment.hanzi([0xb5, 0xe3])], { version: 1, mask: 0 });
    assert.equal(hanzi.toAscii().split("\n")[0], "#######....#..#######");
  });

  it("honors the encoding options", () => {
    const qr = makeSegments([Segment.alphanumeric("HELLO")], {
      error: "H",
      eci: 26,
      fnc1: "first",
    });
    assert.equal(qr.errorLevel, "H");
    const decoded = qr.decode();
    assert.equal(decoded.eci, 26);
    assert.equal(decoded.fnc1, "first");
  });

  it("rejects content invalid for the mode", () => {
    assert.throws(() => makeSegments([Segment.numeric("12A")]), /invalid character/);
    assert.throws(() => makeSegments([Segment.kanji([0x93])]), /double-byte pairs/);
    assert.throws(
      () => makeSegments(["12345" as unknown as ReturnType<typeof Segment.numeric>]),
      TypeError,
    );
  });

  it("is also available as QrCode.makeSegments", () => {
    assert.equal(QrCode.makeSegments([Segment.numeric("12345")]).decode().text, "12345");
  });
});

describe("makeMicroSegments", () => {
  it("encodes a Micro QR symbol from the segments", () => {
    const qr = makeMicroSegments([Segment.numeric("12345")]);
    assert.equal(qr.kind, "micro-qr");
    assert.equal(qr.version, 1);
    assert.equal(qr.decode().text, "12345");
  });

  it("raises for a mode unavailable at the version", () => {
    assert.throws(() => makeMicroSegments([Segment.alphanumeric("HELLO")], { version: 1 }));
  });

  it("is also available as QrCode.makeMicroSegments", () => {
    assert.equal(QrCode.makeMicroSegments([Segment.numeric("1")]).kind, "micro-qr");
  });
});

describe("makeRmqrSegments", () => {
  it("encodes an rMQR symbol from the segments", () => {
    const qr = makeRmqrSegments([Segment.alphanumeric("HELLO")], { size: "R7x43" });
    assert.equal(qr.kind, "rmqr");
    assert.deepEqual([qr.width, qr.height], [43, 7]);
    assert.equal(qr.decode().text, "HELLO");
  });

  it("honors the rMQR options", () => {
    const qr = makeRmqrSegments([Segment.numeric("12345")], { error: "H", fnc1: "first" });
    assert.equal(qr.errorLevel, "H");
    assert.equal(qr.decode().fnc1, "first");
  });

  it("rejects Hanzi, which rMQR does not have", () => {
    assert.throws(
      () => makeRmqrSegments([Segment.hanzi([0xb5, 0xe3])]),
      /Hanzi mode is not available in rMQR/,
    );
  });

  it("is also available as QrCode.makeRmqrSegments", () => {
    assert.equal(QrCode.makeRmqrSegments([Segment.numeric("1")]).kind, "rmqr");
  });
});
