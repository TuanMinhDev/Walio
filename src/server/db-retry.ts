import { Prisma } from "@/generated/prisma/client";

const MAX_TRIES = 5;
/** P2034: MySQL hủy một bên khi hai lệnh khóa lẫn nhau. P2002: bên kia vừa ghi cùng khóa. */
const CONFLICTS = ["P2034", "P2002"];

/** Chạy lại khi đụng nhau. Chỉ dùng cho việc làm lại nhiều lần vẫn ra một kết quả. */
export async function retryOnConflict<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      const conflict = error instanceof Prisma.PrismaClientKnownRequestError && CONFLICTS.includes(error.code);
      if (!conflict || attempt === MAX_TRIES) throw error;
      await new Promise((done) => setTimeout(done, attempt * 20 * Math.random()));
    }
  }
}
