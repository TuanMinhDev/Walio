import "server-only";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "./session";

/** Dùng cho trang. API tự kiểm tra quyền riêng ở http/handler.ts. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}
