import { ButtonLink } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <Empty title="Không tìm thấy trang này" text="Đường dẫn có thể đã đổi hoặc bạn không có quyền xem.">
        <ButtonLink href="/tong-quan">Về tổng quan</ButtonLink>
      </Empty>
    </main>
  );
}
