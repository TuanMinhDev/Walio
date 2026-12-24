"use client";
import { Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";

/** Copy link kết nối đầy đủ (có mật khẩu) của một DB để admin dán vào phần mềm xem/truy vấn DB. */
export function CopyLink({ path, label }: { path: string; label: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const copy = async () => {
    setBusy(true);
    try {
      const { link } = await api.get<{ link: string | null }>(path);
      if (!link) {
        toast("Tài khoản này đang dùng DB chung, không có link riêng.");
        return;
      }
      await navigator.clipboard.writeText(link);
      toast("Đã copy link kết nối DB. Dán vào phần mềm xem DB để truy vấn.", "success");
    } catch {
      toast("Chưa copy được link, thử lại.", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" aria-label={label} disabled={busy} onClick={copy}
      className="grid size-11 shrink-0 place-items-center rounded-xl text-mut transition-colors hover:bg-tint hover:text-primary disabled:opacity-50">
      <Copy aria-hidden className="size-[18px]" />
    </button>
  );
}

/**
 * Form bỏ một link DB trống vào kho cấp tự động. Có người mới đăng ký (chưa được gán trước) thì app lấy lần lượt
 * một DB trống làm DB riêng của họ; hết DB trống thì người mới dùng DB chung. Nằm trong modal "Thêm DB" của trang Kho DB.
 */
export function PoolAddForm({ onDone }: { onDone?: () => void }) {
  const [dbUrl, setDbUrl] = useState("");
  const [note, setNote] = useState("");
  const add = useAction(() => api.post("/admin/storage-pool", { dbUrl, note }), {
    done: "Đã thêm DB vào kho, người đăng ký sau sẽ nhận",
    onDone: () => { setDbUrl(""); setNote(""); onDone?.(); },
  });
  return (
    <form noValidate data-plain className="grid gap-3" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
      <Input label="Link DB trống" value={dbUrl} spellCheck={false} autoComplete="off" placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi"
        onChange={(e) => setDbUrl(e.target.value)} error={add.errorOf("dbUrl")} hint="Mỗi link là một DB riêng. App vào thử và dựng bảng sẵn trước khi lưu." />
      <Input label="Ghi chú (nếu có)" value={note} maxLength={255} autoComplete="off" placeholder="Ví dụ: cluster TiDB free số 2"
        onChange={(e) => setNote(e.target.value)} error={add.errorOf("note")} />
      <div><Button type="submit" disabled={!dbUrl.trim() || add.pending}>{add.pending ? "Đang kiểm…" : "Kiểm và thêm vào kho"}</Button></div>
    </form>
  );
}
