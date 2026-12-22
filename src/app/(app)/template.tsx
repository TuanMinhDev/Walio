"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Mỗi lần đổi màn, nội dung mới hiện dần lên. Chỉ đổi độ mờ để các lớp phủ bên trong vẫn bám đúng màn hình. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.28, ease: "easeOut" }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  );
}
