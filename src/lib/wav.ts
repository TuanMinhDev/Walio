const RATE = 16_000;

/** Mẫu âm thanh một kênh thành tệp WAV 16 bit. */
export function encodeWav(samples: Float32Array, rate = RATE): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true));
  return view.buffer as ArrayBuffer;
}

/**
 * Đổi đoạn ghi âm (iPhone ghi mp4, Chrome ghi webm) sang WAV 16 kHz một kênh: Gemini chắc chắn đọc được, 25 giây khoảng 800 KB.
 * Máy không đổi được thì gửi nguyên đoạn gốc.
 */
export async function toWav(audio: Blob): Promise<Blob> {
  try {
    const decoded = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await audio.arrayBuffer());
    return new Blob([encodeWav(decoded.getChannelData(0), decoded.sampleRate)], { type: "audio/wav" });
  } catch {
    return audio;
  }
}
