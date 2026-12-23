"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Sticker } from "../sticker";
import { ActionSheet } from "../ui/action-sheet";
import { Button } from "../ui/button";
import { useToday, useUser } from "../user-provider";
import { ageOn, isBirthday } from "@/lib/profile";

const SEEN_KEY = "sinh-nhat-da-chuc";
const COLORS = ["#2557e6", "#5a3ff0", "#f4b93f", "#ff6b8a", "#35c4a0", "#8fabff"];
const PIECES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i % 7) * 0.12,
  duration: 1.8 + (i % 5) * 0.35,
  color: COLORS[i % COLORS.length],
  turn: i % 2 ? 360 : -360,
  round: i % 3 === 0,
}));

/** Giấy màu rơi từ trên xuống trong thiệp. */
function Confetti() {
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

/** Đúng ngày sinh nhật, lần đầu mở app trong ngày thì hiện thiệp chúc mừng. Mỗi máy chỉ hiện một lần mỗi ngày. */
export function BirthdayParty() {
  const user = useUser();
  const today = useToday();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!isBirthday(user.birthday, today) || localStorage.getItem(SEEN_KEY) === today) return;
    const timer = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(timer);
  }, [user.birthday, today]);
  if (!open || !user.birthday) return null;
  const close = () => {
    localStorage.setItem(SEEN_KEY, today);
    setOpen(false);
  };
  return (
    <ActionSheet title="Chúc mừng sinh nhật" onClose={close} footer={<Button className="w-full" onClick={close}>Cảm ơn nhé!</Button>}>
      <div className="relative grid justify-items-center gap-3 pt-4 pb-2 text-center">
        <Confetti />
        <motion.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.15 }} className="relative flex items-end gap-1">
          <motion.span animate={{ y: [0, -8, 0] }} transition={{ duration: 2.4, repeat: Infinity }}><Sticker name="ui-balloon" size={48} /></motion.span>
          <Sticker name="ui-cake" size={96} />
          <motion.span animate={{ y: [0, -10, 0] }} transition={{ duration: 2, repeat: Infinity, delay: 0.4 }}><Sticker name="party" size={48} /></motion.span>
        </motion.span>
        <h3 className="relative text-[24px] leading-tight">Chúc mừng sinh nhật, {user.name}!</h3>
        <p className="relative max-w-[26em] text-[16px] leading-relaxed text-mut">
          Chúc bạn tuổi {ageOn(user.birthday, today)} thật nhiều niềm vui, mạnh khỏe, và ví lúc nào cũng đầy. Hôm nay cứ thưởng cho mình một món nhé!
        </p>
      </div>
    </ActionSheet>
  );
}
