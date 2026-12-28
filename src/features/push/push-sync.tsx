"use client";
import { useEffect } from "react";
import { syncPush } from "./push-client";

/** Mở app trên máy đã bật thông báo: gửi lại đăng ký mới nhất cho máy chủ, mỗi phiên một lần. Không hiện gì. */
export function PushSync() {
  useEffect(() => {
    const timer = setTimeout(() => void syncPush().catch(() => undefined), 3000);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
