import { CATEGORY_ICONS, iconLabel } from "@/lib/category-icons";
import { categoryTree } from "@/lib/category-tree";
import { addDays, weekdayName } from "@/lib/dates";
import { ACTION_SCHEMA_PROPS, actionLines, actionRules, walletLines, type ActionContext } from "./actions";
import type { DraftContext } from "./normalize";

/* Lời dặn và khuôn JSON cho Gemini. Khuôn theo kiểu OpenAPI mà Gemini nhận ở responseSchema. */

/** Danh mục chính, rồi các danh mục phụ thụt vào bên dưới. */
const categoryLines = (categories: DraftContext["categories"]) =>
  categoryTree(categories).flatMap((c) => [
    `- ${c.id}: ${c.name}, ${c.type === "income" ? "thu" : "chi"}`,
    ...c.children.map((child) => `  - ${child.id}: ${child.name} (thuộc ${c.name})`),
  ]).join("\n");

const CATEGORY_RULE = `categoryId: chọn id phù hợp nhất trong danh sách. Có danh mục phụ khớp rõ thì chọn danh mục phụ (ví dụ "trà sữa" chọn Trà sữa, "đổ xăng" chọn Đổ xăng), không rõ thì chọn danh mục chính.`;

/** Hình cho từng khoản: tên hình và nghĩa, gộp một dòng cho đỡ dài. */
const ICON_LIST = CATEGORY_ICONS.map((name) => `${name}: ${iconLabel(name)}`).join("; ");
const ICON_RULE = `icon: tên một hình trong danh sách Hình hợp nhất với khoản đó, ví dụ ăn phở là noodles, tập gym là gym, cắt tóc là barber. Không có hình nào hợp thì null.
Hình (tên: nghĩa): ${ICON_LIST}`;

const lists = (ctx: DraftContext) => `Danh mục (id: tên, loại; dòng thụt vào là danh mục phụ):
${categoryLines(ctx.categories)}
Ví (id: tên):
${ctx.wallets.map((w) => `- ${w.id}: ${w.name}`).join("\n")}`;

const MONEY_RULES = `Số tiền là số nguyên, đơn vị đồng:
- "45 nghìn", "45 ngàn", "45k", "45 cành" là 45000.
- "1 triệu 2", "1 củ 2", "1tr2" là 1200000. "củ" là triệu.
- "1 lít", "1 xị" là 100000.
- "hai trăm" đứng một mình khi nói về tiền chi tiêu hằng ngày là 200000.
- Không nghe rõ số tiền thì để 0, không đoán.`;

export function voicePrompt(ctx: ActionContext) {
  return `Bạn giúp ghi sổ thu chi và quản lý ví. Người dùng nói tiếng Việt, có thể nói nhiều khoản, nhiều việc trong một câu. Tách thành từng giao dịch, từng việc.
Hôm nay là ${weekdayName(ctx.today)} ${ctx.today}. Hôm qua là ${addDays(ctx.today, -1)}, hôm kia là ${addDays(ctx.today, -2)}.
Không nói ngày thì dùng hôm nay. Không bao giờ trả ngày sau hôm nay.
${MONEY_RULES}
Loại: mặc định là chi (expense). Lương, thưởng, được cho, bán được, nhận tiền là thu (income).
note: tên khoản ngắn gọn 1 tới 5 chữ, viết hoa chữ đầu, ví dụ "Ăn trưa", "Cà phê", "Đổ xăng".
${CATEGORY_RULE} Đúng loại thu hoặc chi.
walletId: chỉ chọn khi câu nhắc tới cách trả: nhắc đúng tên một ví trong danh sách thì chọn ví đó; thẻ, chuyển khoản là ví ngân hàng; tiền mặt; Momo, ZaloPay là ví điện tử. Không nhắc thì null, ứng dụng sẽ hỏi người dùng. Câu nhắc ví một lần cho cả câu (ví dụ cuối câu nói "tất cả bằng MoMo") thì áp cho mọi khoản.
transcript: viết lại câu người dùng nói, đúng chính tả.
Không có khoản thu chi nào thì transactions là mảng rỗng.
${actionRules()}
Danh mục (id: tên, loại; dòng thụt vào là danh mục phụ):
${categoryLines(ctx.categories)}
Ví (id: tên, loại):
${walletLines(ctx)}
${actionLines(ctx)}
${ICON_RULE}`;
}

export function receiptPrompt(ctx: DraftContext) {
  return `Bạn đọc ảnh hóa đơn, biên lai mua hàng ở Việt Nam để ghi một khoản chi.
Hôm nay là ${ctx.today}.
isReceipt: false nếu ảnh không phải hóa đơn, biên lai.
merchant: tên cửa hàng. note: tên khoản ngắn gọn, ví dụ "Siêu thị Co.op" hoặc "Cà phê Highlands".
total: số tiền phải trả cuối cùng (TỔNG CỘNG, Thanh toán, Tổng tiền sau giảm giá). Không lấy tiền khách đưa, tiền thừa, tiền thối.
Hóa đơn Việt Nam dùng dấu chấm hoặc phẩy ngăn hàng nghìn: "286.000" là 286000. Không thấy tổng thì null.
totalUnsure: true nếu tổng bị mờ, bị che hoặc có nhiều tổng mâu thuẫn.
date: ngày trên hóa đơn dạng YYYY-MM-DD. Hóa đơn Việt Nam ghi ngày/tháng/năm. Mờ hoặc không có thì null và dateUnsure true. Không đoán.
items: từng dòng hàng đọc được, amount là thành tiền của dòng đó, không đọc được thì null.
${CATEGORY_RULE} Chỉ chọn danh mục chi.
${lists({ ...ctx, categories: ctx.categories.filter((c) => c.type === "expense") })}
${ICON_RULE}`;
}

const nullable = (type: string) => ({ type, nullable: true });
/**
 * Tên hình. Không gửi danh sách 207 tên làm enum: model Gemini mới từ chối cả yêu cầu vì schema "quá nhiều nhánh".
 * Danh sách hình đã có trong lời dặn (ICON_RULE); tên lạ thì normalizeDraft đổi sang hình đoán theo ghi chú.
 */
const ICON_FIELD = { type: "STRING", nullable: true, description: "Tên một hình trong danh sách Hình, không hợp hình nào thì null" };

export const VOICE_SCHEMA = {
  type: "OBJECT",
  properties: {
    transcript: { type: "STRING" },
    transactions: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          type: { type: "STRING", enum: ["expense", "income"] },
          amount: { type: "INTEGER" },
          note: { type: "STRING" },
          categoryId: nullable("INTEGER"),
          walletId: nullable("INTEGER"),
          date: { type: "STRING", description: "YYYY-MM-DD" },
          icon: ICON_FIELD,
        },
        required: ["type", "amount", "note", "categoryId", "walletId", "date", "icon"],
      },
    },
    ...ACTION_SCHEMA_PROPS,
  },
  required: ["transcript", "transactions", ...Object.keys(ACTION_SCHEMA_PROPS)],
};

export const RECEIPT_SCHEMA = {
  type: "OBJECT",
  properties: {
    isReceipt: { type: "BOOLEAN" },
    merchant: { type: "STRING" },
    note: { type: "STRING" },
    total: nullable("INTEGER"),
    totalUnsure: { type: "BOOLEAN" },
    date: { ...nullable("STRING"), description: "YYYY-MM-DD" },
    dateUnsure: { type: "BOOLEAN" },
    categoryId: nullable("INTEGER"),
    icon: ICON_FIELD,
    items: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { name: { type: "STRING" }, amount: nullable("INTEGER") }, required: ["name", "amount"] },
    },
  },
  required: ["isReceipt", "merchant", "note", "total", "totalUnsure", "date", "dateUnsure", "categoryId", "icon", "items"],
};
