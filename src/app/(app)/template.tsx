"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Mỗi lần đổi màn, nội dung mới trượt nhẹ lên và rõ dần. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="flex flex-1 flex-col">
      {children}
    </motion.div>
  );
}
