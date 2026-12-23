"use client";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Confetti } from "../confetti";
import { Sticker } from "../sticker";
import { ActionSheet } from "../ui/action-sheet";
import { Button } from "../ui/button";
import { useToday, useUser } from "../user-provider";
import { ageOn, isBirthday } from "@/lib/profile";

const SEEN_KEY = "sinh-nhat-da-chuc";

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
