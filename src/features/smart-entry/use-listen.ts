"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { detectPlatform } from "@/lib/push";
import { toWav } from "@/lib/wav";

/** Phần nhỏ của Web Speech API cần dùng. Chrome, Edge, Safari có; Firefox không có. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type RecognitionClass = new () => Recognition;

/** Kết quả nghe: chữ do trình duyệt nghe ra, hoặc đoạn ghi âm để máy chủ nghe giúp. */
export type Heard = { text: string } | { audio: Blob };
export type ListenState = "idle" | "listening" | "error";
/** speech: trình duyệt nghe ra chữ. opening: đang chờ mở micro. record: đang ghi âm. */
export type ListenMode = "speech" | "opening" | "record";

const SILENCE_MS = 2200;
const MAX_MS = 25_000;
/** Bấm dừng mà trình duyệt không báo xong trong chừng này thì tự kết thúc. */
const STOP_WAIT_MS = 1500;
const RECORD_TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];

/**
 * iPhone, iPad có sẵn API này nhưng từ iOS 27 thường mở micro xong là im: không ra chữ, không báo lỗi, không báo kết thúc
 * (bugs.webkit.org/show_bug.cgi?id=321436). Mọi trình duyệt trên iOS đều dính, nên ở đó luôn ghi âm.
 */
function recognitionClass(): RecognitionClass | undefined {
  if (detectPlatform().ios) return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Chưa có quyền dùng micro. Bạn cho phép micro trong cài đặt trình duyệt, hoặc gõ câu thay nhé.",
  "audio-capture": "Không tìm thấy micro trên máy này.",
  "no-speech": "Chưa nghe thấy gì. Bạn bấm mic rồi nói lại nhé.",
};

/**
 * Nghe một câu nói. Ưu tiên nhận diện ngay trên trình duyệt (chữ hiện ra trong lúc nói, tự dừng khi im lặng).
 * Trình duyệt không có, hoặc iPhone, thì ghi âm, bấm dừng là gửi đoạn ghi âm lên máy chủ.
 * start() phải gọi ngay trong lúc người dùng bấm, vì Safari chỉ cho mở micro khi đó.
 */
export function useListen(onHeard: (heard: Heard) => void) {
  const [state, setState] = useState<ListenState>("idle");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ListenMode>("speech");
  const stopRef = useRef<() => void>(() => {});
  const abortRef = useRef<() => void>(() => {});
  /** Số lượt nghe. Bấm hủy hay nghe lại là sang lượt mới: lượt cũ còn đang chờ mở micro thì tự bỏ. */
  const runRef = useRef(0);
  const heardRef = useRef(onHeard);
  useEffect(() => {
    heardRef.current = onHeard;
  });

  const fail = (message: string) => {
    setError(message);
    setState("error");
  };

  const startRecording = useCallback(async (run: number) => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      fail("Trình duyệt này chưa nghe được giọng nói. Bạn gõ câu thay nhé.");
      return;
    }
    setMode("opening");
    stopRef.current = () => {};
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      if (run === runRef.current) fail(ERRORS["not-allowed"]);
      return;
    }
    // Trong lúc chờ mở micro đã bấm hủy (ví dụ Gõ câu thay) hoặc đóng tấm: tắt micro, không ghi, không gửi gì.
    if (run !== runRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const mimeType = RECORD_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    let cancelled = false;
    const timer = setTimeout(() => recorder.state === "recording" && recorder.stop(), MAX_MS);
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      if (cancelled) return;
      const audio = new Blob(chunks, { type: (recorder.mimeType || "audio/webm").split(";")[0] });
      if (audio.size < 2000) {
        fail(ERRORS["no-speech"]);
        return;
      }
      setState("idle");
      const wav = await toWav(audio);
      if (run === runRef.current) heardRef.current({ audio: wav });
    };
    stopRef.current = () => recorder.state === "recording" && recorder.stop();
    abortRef.current = () => {
      cancelled = true;
      if (recorder.state === "recording") recorder.stop();
    };
    recorder.start();
    setMode("record");
  }, []);

  const start = useCallback(() => {
    abortRef.current();
    const run = ++runRef.current;
    setText("");
    setError(null);
    setState("listening");
    const Recognition = recognitionClass();
    if (!Recognition) {
      void startRecording(run);
      return;
    }
    setMode("speech");
    const rec = new Recognition();
    rec.lang = "vi-VN";
    rec.continuous = true;
    rec.interimResults = true;
    let heard = "";
    let errorCode = "";
    let finished = false;
    let silence: ReturnType<typeof setTimeout> | undefined;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      rec.stop();
      clearTimeout(giveUp);
      giveUp = setTimeout(() => finish(), STOP_WAIT_MS);
    };
    const limit = setTimeout(stop, MAX_MS);
    rec.onresult = (e) => {
      // Ghép lại từ đầu mỗi lần, tránh bị lặp chữ trên Chrome Android.
      heard = Array.from(e.results, (r) => r[0].transcript).join(" ").replace(/\s+/g, " ").trim();
      setText(heard);
      clearTimeout(silence);
      silence = setTimeout(stop, SILENCE_MS);
    };
    rec.onerror = (e) => {
      errorCode = e.error;
    };
    const clear = () => [silence, limit, giveUp].forEach(clearTimeout);
    const finish = () => {
      if (finished) return;
      finished = true;
      clear();
      // Máy không gọi được dịch vụ nhận diện (mất mạng, trình duyệt chặn): chuyển sang ghi âm.
      if (!heard && ["network", "language-not-supported", "service-not-allowed"].includes(errorCode)) {
        void startRecording(run);
        return;
      }
      if (heard) {
        setState("idle");
        heardRef.current({ text: heard });
      } else fail(ERRORS[errorCode] ?? ERRORS["no-speech"]);
    };
    rec.onend = finish;
    stopRef.current = stop;
    abortRef.current = () => {
      finished = true;
      clear();
      rec.abort();
    };
    try {
      rec.start();
    } catch {
      finished = true;
      clear();
      void startRecording(run);
    }
  }, [startRecording]);

  const cancel = useCallback(() => {
    runRef.current++;
    abortRef.current();
    abortRef.current = () => {};
    setState("idle");
  }, []);

  useEffect(() => () => {
    runRef.current++;
    abortRef.current();
  }, []);
  return { state, text, error, mode, start, stop: () => stopRef.current(), cancel };
}
