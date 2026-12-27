import { useSyncExternalStore } from "react";

/** hello: mở bằng lời chào (người mới đăng ký). Bấm nút ? thì vào thẳng bước đầu. */
type TourState = { open: boolean; hello: boolean };

const CLOSED: TourState = { open: false, hello: false };
let state = CLOSED;
const listeners = new Set<() => void>();

function set(next: TourState) {
  state = next;
  listeners.forEach((listener) => listener());
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const openTour = (hello = false) => set({ open: true, hello });
export const closeTour = () => set(CLOSED);

export const useTour = () => useSyncExternalStore(subscribe, () => state, () => CLOSED);
/** Đang hướng dẫn: các lời mời khác (Face ID, bong bóng trợ lý) chờ tới khi xong. */
export const useTouring = () => useTour().open;

/** Dấu "vừa đăng ký trên máy này", để Tổng quan tự mở lời chào và hướng dẫn một lần. */
const NEW_USER_KEY = "can-huong-dan";

export function markNewUser() {
  try {
    localStorage.setItem(NEW_USER_KEY, "1");
  } catch {
    // Trình duyệt chặn lưu (chế độ riêng tư): bỏ qua, người dùng vẫn bấm nút ? được.
  }
}

export function hasNewUser() {
  try {
    return localStorage.getItem(NEW_USER_KEY) === "1";
  } catch {
    return false;
  }
}

/** Lấy dấu ra và xóa luôn, để tải lại trang hay người khác đăng nhập trên máy này không hiện lại. */
export function takeNewUser() {
  const had = hasNewUser();
  try {
    localStorage.removeItem(NEW_USER_KEY);
  } catch {
    // Như trên.
  }
  return had;
}
