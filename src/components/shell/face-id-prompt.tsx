"use client";
import { ScanFace } from "lucide-react";
import { useEffect, useState } from "react";
import { canUseFaceId, faceIdName, unlockHint } from "@/features/auth/face-id";
import { useEnableFaceId, usePasskeys } from "@/features/settings/face-id-section";
import { useTouring } from "@/features/tour/tour-store";
import { isBirthday } from "@/lib/profile";
import { ActionSheet } from "../ui/action-sheet";
import { Button } from "../ui/button";
import { useToday, useUser } from "../user-provider";

const ASKED_KEY = "da-hoi-face-id";

/**
 * Lần đầu vào app trên máy có Face ID mà tài khoản chưa bật ở đâu cả: mời bật một lần. Hôm sinh nhật thì để thiệp chúc mừng hiện trước.
 * Người mới đăng ký đang xem hướng dẫn thì chờ hướng dẫn xong mới mời.
 */
export function FaceIdPrompt() {
  const user = useUser();
  const today = useToday();
  const { data } = usePasskeys();
  const [name, setName] = useState<string | null>(null);
  const close = () => {
    localStorage.setItem(ASKED_KEY, "1");
    setName(null);
  };
  const enable = useEnableFaceId();
  // Đóng tấm này trước rồi mới mở Face ID, để hộp quét của máy không chồng lên tấm đang mở.
  const start = () => {
    close();
    void enable.run();
  };
  const none = data?.length === 0;
  const touring = useTouring();
  useEffect(() => {
    if (!none || touring || isBirthday(user.birthday, today) || localStorage.getItem(ASKED_KEY)) return;
    let alive = true;
    const timer = setTimeout(() => void canUseFaceId().then((ok) => alive && ok && setName(faceIdName())), 2500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [none, touring, user.birthday, today]);
  if (!name) return null;
  return (
    <ActionSheet title="Đăng nhập nhanh hơn" onClose={close}
      footer={<div className="grid gap-2.5 sm:grid-cols-2">
        <Button onClick={start}><ScanFace aria-hidden />Bật {name}</Button>
        <Button variant="light" onClick={close}>Để sau</Button>
      </div>}>
      <div className="grid justify-items-center gap-3 py-3 text-center">
        <span className="grid size-20 place-items-center rounded-[28px] bg-tint text-primary"><ScanFace aria-hidden className="size-11" strokeWidth={1.6} /></span>
        <p className="max-w-[24em] text-[16px] leading-relaxed">Bật {name} để lần sau chỉ cần {unlockHint(name)} là vào app, không phải gõ mật khẩu.</p>
        <p className="text-[14px] text-mut">Đổi ý thì tắt trong Cài đặt.</p>
      </div>
    </ActionSheet>
  );
}
