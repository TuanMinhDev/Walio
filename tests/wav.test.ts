import { describe, expect, it } from "vitest";
import { encodeWav } from "@/lib/wav";

describe("encodeWav", () => {
  it("ghi đúng phần đầu WAV và giới hạn mẫu quá to", () => {
    const view = new DataView(encodeWav(new Float32Array([0, 1, -2])));
    const text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));
    expect([text(0), text(8), text(36)]).toEqual(["RIFF", "WAVE", "data"]);
    expect([view.byteLength, view.getUint32(24, true), view.getUint32(40, true)]).toEqual([50, 16_000, 6]);
    expect([44, 46, 48].map((at) => view.getInt16(at, true))).toEqual([0, 32767, -32767]);
  });
});
