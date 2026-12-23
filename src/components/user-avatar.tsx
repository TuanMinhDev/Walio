"use client";
import { avatarSrc } from "@/lib/profile";
import { cn } from "@/lib/cn";
import { useToday, useUser } from "./user-provider";

type Props = { src: string | null; name: string; className?: string };

/** Ảnh đại diện tròn. Chưa có ảnh thì hiện chữ cái đầu của tên. Cỡ và nền đặt qua className. */
export function Avatar({ src, name, className }: Props) {
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-tint font-semibold text-strong", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ, có thể là ảnh tự tải nằm sau đăng nhập */}
      {src ? <img src={src} alt="" draggable={false} className="size-full object-cover" /> : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Ảnh đại diện của người đang đăng nhập. */
export function UserAvatar({ className }: { className?: string }) {
  const user = useUser();
  return <Avatar src={avatarSrc(user, useToday())} name={user.name} className={className} />;
}
