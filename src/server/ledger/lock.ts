import { db } from "../db";
import { AppError, conflict } from "../http/errors";
import type { Ledger } from "./context";

/** Khóa tự hết hạn nếu máy chủ dừng giữa chừng. Phải dài hơn maxDuration (300 giây) của hai API chuyển DB và chuyển ảnh. */
const LOCK_MS = 10 * 60_000;
/** Chờ các lệnh ghi đã qua cửa trước khi khóa chạy nốt. Lệnh nào vẫn lọt thì bước so từng dòng trong moveLedger bắt được. */
const SETTLE_MS = 1500;

export const isMoving = (until: Date | null | undefined) => Boolean(until && until > new Date());

/** Đang chuyển dữ liệu thì chỉ cho xem, không cho ghi. */
export function assertWritable(ledger: Ledger, method: string) {
  if (ledger.moving && method !== "GET" && method !== "HEAD") {
    throw new AppError(423, "Đang chuyển dữ liệu của bạn sang chỗ mới. Bạn vẫn xem được, thử lưu lại sau ít phút.");
  }
}

/** Khóa ghi sổ của một người trong lúc chạy run, xong hay lỗi đều mở. Hai lần chuyển cùng một người không chạy chồng nhau. */
export async function withMoveLock<T>(userId: number, run: () => Promise<T>): Promise<T> {
  const until = new Date(Date.now() + LOCK_MS);
  const { count } = await db.user.updateMany({
    where: { id: userId, OR: [{ movingUntil: null }, { movingUntil: { lte: new Date() } }] },
    data: { movingUntil: until },
  });
  // Không có tài khoản thì để run tự báo không tìm thấy.
  if (!count && (await db.user.count({ where: { id: userId } }))) throw conflict("Tài khoản này đang được chuyển dữ liệu. Bạn đợi xong rồi thử lại.");
  try {
    if (count) await new Promise((done) => setTimeout(done, SETTLE_MS));
    return await run();
  } finally {
    // Chỉ mở khóa của chính mình. Không mở được thì khóa tự hết hạn.
    if (count) {
      await db.user.updateMany({ where: { id: userId, movingUntil: until }, data: { movingUntil: null } })
        .catch((error) => console.error("Chưa mở được khóa chuyển dữ liệu:", error));
    }
  }
}
