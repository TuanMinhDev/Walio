"use client";
import { createContext, useContext, type ReactNode } from "react";
import { todayIn } from "@/lib/dates";
import type { CurrentUser } from "@/lib/types";

const UserContext = createContext<CurrentUser | null>(null);

export function UserProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return <UserContext value={user}>{children}</UserContext>;
}

export function useUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error("useUser phải nằm trong UserProvider");
  return user;
}

/** Hôm nay theo múi giờ của người dùng, không theo múi giờ của máy chủ. */
export const useToday = () => todayIn(useUser().timezone);
