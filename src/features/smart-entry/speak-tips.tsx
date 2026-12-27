"use client";
import { CircleHelp, Lightbulb } from "lucide-react";
import { Sticker } from "@/components/sticker";
import { TextButton } from "@/components/ui/button";
import type { WalletDto } from "@/lib/types";

type Wallets = Pick<WalletDto, "name" | "type">[];

/** Cách nhắc tới một ví khi nói: ví tiền mặt nói "tiền mặt", ví khác nói "bằng <tên ví>". */
const sayWallet = (w: Wallets[number]) => (w.type === "cash" ? w.name.toLowerCase() : `bằng ${w.name}`);
/** Các ví hay dùng để trả, bỏ ví tiết kiệm. */
const spendWallets = (wallets: Wallets) => wallets.filter((w) => w.type !== "savings");

/** Câu mẫu dùng đúng tên ví của người dùng. */
function example(wallets: Wallets) {
  const other = spendWallets(wallets).find((w) => w.type === "ewallet") ?? spendWallets(wallets).find((w) => w.type !== "cash");
  return `Ăn phở 50 nghìn tiền mặt, cà phê 30k ${other ? sayWallet(other) : "quẹt thẻ"}`;
}

/** Thẻ gọn lúc đang nghe: nói đủ 3 ý, một câu mẫu, và nút mở hướng dẫn đủ. */
export function TipCard({ wallets, onMore }: { wallets: Wallets; onMore: () => void }) {
  return (
    <div className="grid w-full max-w-[26em] gap-2 rounded-2xl bg-top px-4 py-3 text-left inset-ring-1 inset-ring-track">
      <p className="text-[13.5px] font-semibold text-mut">Nói đủ 3 ý là AI ghi đúng ngay</p>
      <p className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-semibold text-mut">
        {["Mua gì", "Bao nhiêu", "Ví nào"].map((part, i) => (
          <span key={part} className="contents">
            {i > 0 && <span aria-hidden>+</span>}
            <span className="rounded-lg bg-white px-2.5 py-1 text-strong inset-ring-1 inset-ring-track">{part}</span>
          </span>
        ))}
      </p>
      <p className="text-[15px] leading-snug">Ví dụ: “{example(wallets)}”</p>
      <TextButton onClick={onMore} className="justify-self-start"><CircleHelp aria-hidden />Xem đủ cách nói</TextButton>
    </div>
  );
}

/** Hướng dẫn đủ: đúng với những gì AI đang hiểu (xem MONEY_RULES và lời dặn trong smart-entry/prompts.ts). */
export function SpeakGuide({ wallets }: { wallets: Wallets }) {
  const names = wallets.map((w) => w.name).join(", ");
  const first = spendWallets(wallets)[0];
  const bank = wallets.find((w) => w.type === "bank");
  const tips = [
    ["ui-cash", "Số tiền", "“45 nghìn”, “45k”, “50 cành”. “1 lít” là 100 nghìn, “2 củ” là 2 triệu, “1 triệu 2” là 1.200.000."],
    ["ui-wallet", "Trả bằng ví nào", `“bằng MoMo”, “quẹt thẻ”, “chuyển khoản”, “tiền mặt”. Nói đúng tên ví của bạn: ${names}.`],
    ["ui-calendar", "Ngày", "“hôm qua”, “hôm kia”, “ngày 20”. Không nói ngày thì tính là hôm nay."],
    ["ui-memo", "Nhiều khoản", "Nói liền một câu, ngắt bằng “rồi”, “với lại”. Gõ thì cách nhau bằng dấu phẩy."],
    ["money-wings", "Khoản thu", "“nhận lương”, “được cho”, “bán được” là tiền vào ví."],
    ["ui-bank", "Tạo ví, chuyển tiền", "“Tạo ví ZaloPay 300 nghìn”, “chuyển 500k từ Vietcombank sang MoMo”, “nạp 1 triệu vào MoMo”."],
    ["ui-target", "Tiết kiệm", "“Tiết kiệm mua laptop 20 triệu trong 6 tháng”, “góp 1 triệu vào quỹ laptop”, “rút 500k từ quỹ laptop”."],
    ["ui-handshake", "Khoản nợ", "“Cho Nam mượn 200k tiền mặt”, “vay chị Lan 1 triệu”, “Nam trả 100k”."],
    ["ui-sparkles", "Sửa khoản đã ghi", "“Sửa ăn trưa hôm qua thành 50 nghìn”, “cà phê lúc nãy trả bằng MoMo”. AI chưa rõ khoản nào thì hỏi lại bạn."],
  ] as const;
  return (
    <div className="grid gap-4 pt-1">
      <p className="text-[15px] text-mut">AI hiểu cách nói hằng ngày. Cứ nói tự nhiên như kể cho bạn bè nghe. Bấm Chốt thì AI chỉ đưa ra các việc để bạn xem, bấm Làm mới thật sự ghi. Không xóa được bằng giọng nói.</p>
      <ul className="grid">
        {tips.map(([sticker, title, text]) => (
          <li key={title} className="flex gap-3 border-b border-line py-2.5 last:border-0">
            <Sticker name={sticker} size={32} />
            <div className="min-w-0">
              <h3 className="text-[15.5px] font-semibold">{title}</h3>
              <p className="text-[14.5px] leading-snug text-mut">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="grid gap-1.5 rounded-2xl bg-top px-4 py-3 inset-ring-1 inset-ring-track">
        <p className="text-[13.5px] font-semibold text-mut">Câu mẫu</p>
        <p className="text-[15px] leading-snug">“Hôm qua ăn trưa 45 nghìn với lại cà phê 30 nghìn {first ? sayWallet(first) : "tiền mặt"}”</p>
        <p className="text-[15px] leading-snug">“Nhận lương 12 triệu {bank ? `vào ${bank.name}` : "chuyển khoản"}”</p>
      </div>
    </div>
  );
}

/** Nhắc một dòng sau khi tách: câu nói thiếu ví thì gợi ý cách nói lần sau cho khỏi phải chọn. */
export function WalletNudge({ wallets }: { wallets: Wallets }) {
  const [a, b] = spendWallets(wallets);
  if (!a) return null;
  return (
    <p className="mt-2 flex gap-2 border-t border-dashed border-track pt-2 text-[14px] leading-snug">
      <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-warn-fill" />
      <span>Lần sau nói thêm “{sayWallet(a)}”{b ? <> hay “{sayWallet(b)}”</> : null} là khỏi phải chọn ví.</span>
    </p>
  );
}
