"use client";
import { useQuery } from "@tanstack/react-query";
import { Copy, DatabaseZap, Trash2 } from "lucide-react";
import { useState } from "react";
import { SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import type { StoragePoolDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";

/** Copy link kết nối đầy đủ (có mật khẩu) của một DB để admin dán vào phần mềm xem/truy vấn DB. */
function CopyLink({ path, label }: { path: string; label: string }) {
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

function PoolRow({ item }: { item: StoragePoolDto }) {
  const remove = useAction(() => api.delete(`/admin/storage-pool/${item.id}`), { done: "Đã xóa DB khỏi kho" });
  const free = !item.assignedTo;
  return (
    <li className="flex items-center gap-2 py-3">
      <div className="grid min-w-0 flex-1 gap-1.5">
        <span title={item.dbLabel} className="block truncate font-semibold text-strong">{item.dbLabel}</span>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {free ? <Tag tone="mut">Còn trống</Tag> : <Tag tone="good">Đang cấp cho {item.assignedTo!.name}</Tag>}
          {!free && <small className="truncate text-[13px] text-mut">{item.assignedTo!.handle}</small>}
          {item.note && <small className="truncate text-[13px] text-mut">· {item.note}</small>}
        </div>
      </div>
      <CopyLink path={`/admin/storage-pool/${item.id}/link`} label={`Copy link DB ${item.dbLabel}`} />
      {free && (
        <button type="button" aria-label={`Xóa DB ${item.dbLabel} khỏi kho`} disabled={remove.pending} onClick={() => remove.run()}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-mut transition-colors hover:bg-danger-bg hover:text-danger disabled:opacity-50">
          <Trash2 aria-hidden className="size-[18px]" />
        </button>
      )}
    </li>
  );
}

/** Kho DB trống: admin bỏ sẵn link DB, người mới đăng ký tự nhận một DB làm DB riêng (lấy lần lượt). */
export function StoragePool() {
  const pool = useQuery({ queryKey: ["storage-pool"], queryFn: () => api.get<StoragePoolDto[]>("/admin/storage-pool") });
  const [dbUrl, setDbUrl] = useState("");
  const [note, setNote] = useState("");
  const add = useAction(() => api.post("/admin/storage-pool", { dbUrl, note }), {
    done: "Đã thêm DB vào kho",
    onDone: () => { setDbUrl(""); setNote(""); },
  });
  const free = pool.data?.filter((p) => !p.assignedTo).length ?? 0;
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><DatabaseZap aria-hidden className="size-5 text-primary" />Kho DB cấp tự động</span>}>
        {pool.data && pool.data.length > 0 && <Tag tone={free ? "good" : "warn"}>{free} trống / {pool.data.length} DB</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Bỏ sẵn link các DB trống vào đây. Có người mới đăng ký (chưa được gán trước) thì app lấy <b>một DB trống</b> làm DB riêng của họ, lấy lần lượt từ trên xuống. Hết DB trống thì người mới dùng DB chung với admin. Bấm nút copy để lấy link kết nối mà truy vấn DB khi cần.
      </p>
      {pool.data && pool.data.length > 0 && <ul className="mt-2 divide-y divide-line">{pool.data.map((p) => <PoolRow key={p.id} item={p} />)}</ul>}
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
        <Input label="Link DB trống" value={dbUrl} spellCheck={false} autoComplete="off" placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi"
          onChange={(e) => setDbUrl(e.target.value)} error={add.errorOf("dbUrl")} hint="Mỗi link là một DB riêng. App vào thử và dựng bảng sẵn trước khi lưu." />
        <Input label="Ghi chú (nếu có)" value={note} maxLength={255} autoComplete="off" placeholder="Ví dụ: cluster TiDB free số 2"
          onChange={(e) => setNote(e.target.value)} error={add.errorOf("note")} />
        <div><Button type="submit" disabled={!dbUrl.trim() || add.pending}>{add.pending ? "Đang kiểm" : "Kiểm và thêm vào kho"}</Button></div>
      </form>
    </section>
  );
}
