import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./session";

/** Trang đầu tiên của admin sau khi đăng nhập. */
export const ADMIN_HOME = "/quan-tri/tai-khoan";

/** Dùng cho trang. API tự kiểm tra quyền riêng ở http/handler.ts. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  return user;
}

/** Trang sổ thu chi. Admin không có sổ nên được đưa sang trang quản trị. */
export async function requireMember() {
  const user = await requireUser();
  if (user.role === "admin") redirect(ADMIN_HOME);
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}
