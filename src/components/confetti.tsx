"use client";
import { motion } from "motion/react";

const COLORS = ["#2557e6", "#5a3ff0", "#f4b93f", "#ff6b8a", "#35c4a0", "#8fabff"];
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 7) * 0.12,
  duration: 1.8 + (i % 5) * 0.35,
  color: COLORS[i % COLORS.length],
  turn: i % 2 ? 360 : -360,
  round: i % 3 === 0,
}));

/** Giấy màu rơi từ trên xuống, đặt trong một khối relative (thiệp sinh nhật, mừng đủ tiền mục tiêu). */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-56 overflow-hidden">
      {PIECES.map((p, i) => (
        <motion.span key={i} className="absolute top-0 block" style={{ left: `${p.left}%`, background: p.color, width: p.round ? 8 : 7, height: p.round ? 8 : 12, borderRadius: p.round ? 99 : 2 }}
          initial={{ y: -20, opacity: 0, rotate: 0 }} animate={{ y: 230, opacity: [0, 1, 1, 0], rotate: p.turn }}
          transition={{ delay: p.delay, duration: p.duration, repeat: Infinity, repeatDelay: 0.4, ease: "easeIn" }} />
      ))}
    </div>
  );
}
