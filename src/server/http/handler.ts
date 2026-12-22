import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z, type ZodType } from "zod";
import type { CurrentUser } from "@/lib/types";
import { getCurrentUser } from "../auth/session";
import { withLedger } from "../ledger/context";
import { ledgerFor } from "../ledger/resolve";
import { AppError, badRequest, forbidden, unauthorized } from "./errors";

type Schemas<B, Q> = { body?: ZodType<B>; query?: ZodType<Q> };
type Context<U, B, Q> = { req: NextRequest; user: U; body: B; query: Q; params: Record<string, string> };
type RouteArgs = { params: Promise<Record<string, string | string[] | undefined>> };
type Access = "public" | "user" | "admin";

function parse<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw badRequest(issue.message, issue.path.join("."));
}

/** Chặn trang web khác gửi lệnh thay người dùng. Cookie SameSite=Lax là lớp chặn thứ nhất. */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (origin && URL.parse(origin)?.host !== req.headers.get("host")) throw forbidden();
  if (req.headers.get("sec-fetch-site") === "cross-site") throw forbidden();
}

/** Đọc form có tệp đính kèm (ảnh hóa đơn, ghi âm). */
export async function readForm(req: NextRequest) {
  try {
    return await req.formData();
  } catch {
    throw badRequest("Dữ liệu gửi lên không đúng định dạng");
  }
}

async function readJson(req: NextRequest) {
  try {
    return await req.json();
  } catch {
    throw badRequest("Dữ liệu gửi lên không đúng định dạng");
  }
}

function toResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json({ message: error.message, field: error.field }, { status: error.status });
  }
  console.error(error);
  const hint = process.env.NODE_ENV === "development" ? " Lý do nằm ở cửa sổ đang chạy npm run dev." : "";
  return NextResponse.json({ message: `Máy chủ gặp lỗi, bạn thử lại sau.${hint}` }, { status: 500 });
}

function build<U, B, Q>(access: Access, schemas: Schemas<B, Q>, run: (ctx: Context<U, B, Q>) => Promise<unknown>) {
  return async (req: NextRequest, args: RouteArgs) => {
    try {
      assertSameOrigin(req);
      const user = access === "public" ? null : await getCurrentUser();
      if (access !== "public" && !user) throw unauthorized();
      if (access === "admin" && user?.role !== "admin") throw forbidden();

      const query = schemas.query ? parse(schemas.query, Object.fromEntries(req.nextUrl.searchParams)) : undefined;
      const body = schemas.body ? parse(schemas.body, await readJson(req)) : undefined;
      const params = (await args.params) as Record<string, string>;
      const exec = () => run({ req, user: user as U, body: body as B, query: query as Q, params });
      // Người đã đăng nhập đọc ghi sổ ở kho của mình: kho riêng admin gán, hoặc DB trong .env.
      const result = user ? await withLedger(await ledgerFor(user), exec) : await exec();
      return result instanceof Response ? result : NextResponse.json(result ?? { ok: true });
    } catch (error) {
      return toResponse(error);
    }
  };
}

type Run<U, B, Q> = (ctx: Context<U, B, Q>) => Promise<unknown>;
export const publicApi = <B, Q>(s: Schemas<B, Q>, run: Run<null, B, Q>) => build("public", s, run);
export const userApi = <B, Q>(s: Schemas<B, Q>, run: Run<CurrentUser, B, Q>) => build("user", s, run);
export const adminApi = <B, Q>(s: Schemas<B, Q>, run: Run<CurrentUser, B, Q>) => build("admin", s, run);

const idSchema = z.coerce.number().int().positive();
export function idParam(params: Record<string, string>) {
  return parse(idSchema, params.id);
}
