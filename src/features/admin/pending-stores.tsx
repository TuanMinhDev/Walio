"use client";
import { useQuery } from "@tanstack/react-query";
import { Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { PendingStoreDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { CloudFields } from "./cloud-section";

const NO_CLOUD = { cloudName: "", apiKey: "", apiSecret: "" };

function PendingRow({ item }: { item: PendingStoreDto }) {
  const remove = useAction(() => api.delete(`/admin/pending-stores/${item.id}`), { done: "Đã bỏ gán trước" });
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="grid min-w-0 flex-1 gap-1.5">
        <div className="min-w-0">
          <b className="block truncate">{item.account.includes("@") ? item.account : `@${item.account}`}</b>
          <small className="block truncate text-[13.5px] text-mut">Chưa đăng ký{item.note && ` · ${item.note}`}</small>
        </div>
        <div className="flex min-w-0 flex-wrap gap-1.5">
          {/* Tên máy chủ DB dài: cắt bớt trên điện thoại thay vì tràn sang nút xóa. */}
          {item.dbLabel ? <span title={item.dbLabel} className="max-w-full truncate rounded-lg bg-tint px-2.5 py-1 text-[13.5px] leading-tight font-semibold text-strong">DB riêng · {item.dbLabel}</span> : <Tag tone="mut">DB chung</Tag>}
          {item.cloudName ? <Tag tone="tint">Ảnh · {item.cloudName}</Tag> : <Tag tone="mut">Ảnh chung</Tag>}
        </div>
      </div>
      <button type="button" aria-label={`Bỏ gán trước cho ${item.account}`} disabled={remove.pending} onClick={() => remove.run()}
        className="grid size-11 shrink-0 place-items-center rounded-xl text-mut transition-colors hover:bg-danger-bg hover:text-danger disabled:opacity-50">
        <Trash2 aria-hidden className="size-[18px]" />
      </button>
    </li>
  );
}

/** Gán trước DB riêng, Cloudinary riêng cho người chưa đăng ký: họ đăng ký xong là dùng luôn chỗ riêng. */
export function PendingStores() {
  const pending = useQuery({ queryKey: ["pending-stores"], queryFn: () => api.get<PendingStoreDto[]>("/admin/pending-stores") });
  const [account, setAccount] = useState("");
  const [dbUrl, setDbUrl] = useState("");
  const [cloud, setCloud] = useState(NO_CLOUD);
  const [note, setNote] = useState("");
  const add = useAction(() => api.post("/admin/pending-stores", { account, dbUrl, ...cloud, note }), {
    done: "Đã gán trước",
    onDone: () => { setAccount(""); setDbUrl(""); setCloud(NO_CLOUD); setNote(""); },
  });
  const hasPlace = Boolean(dbUrl.trim() || cloud.cloudName.trim());
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><UserPlus aria-hidden className="size-5 text-primary" />Gán trước cho người chưa đăng ký</span>}>
        {pending.data && pending.data.length > 0 && <Tag tone="tint">{pending.data.length} đang chờ</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Nhập email hoặc tên đăng nhập người đó sẽ dùng. Khi họ đăng ký đúng tên này, sổ và ảnh vào thẳng chỗ riêng; ai chưa được gán thì dùng DB chung và Cloudinary chung.
      </p>
      {pending.data && pending.data.length > 0 && <ul className="mt-2 divide-y divide-line">{pending.data.map((p) => <PendingRow key={p.id} item={p} />)}</ul>}
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Số điện thoại hoặc email" value={account} spellCheck={false} autoComplete="off" autoCapitalize="none" placeholder="0912345678 hoặc ten@email.com"
            onChange={(e) => setAccount(e.target.value)} error={add.errorOf("account")} />
          <Input label="Ghi chú (nếu có)" value={note} maxLength={255} autoComplete="off" onChange={(e) => setNote(e.target.value)} error={add.errorOf("note")} />
        </div>
        <Input label="Link DB riêng" value={dbUrl} spellCheck={false} autoComplete="off" placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi"
          onChange={(e) => setDbUrl(e.target.value)} error={add.errorOf("dbUrl")} hint="Để trống nếu chỉ gán Cloudinary riêng. App vào thử DB và dựng bảng sẵn." />
        <CloudFields value={cloud} onChange={setCloud} hasSecret={false} errorOf={add.errorOf} />
        <p className="text-[14px] text-mut">Ba ô Cloudinary để trống cả ba nếu người này dùng Cloudinary chung.</p>
        <div><Button type="submit" disabled={!account.trim() || !hasPlace || add.pending}>{add.pending ? "Đang kiểm" : "Kiểm và gán trước"}</Button></div>
      </form>
    </section>
  );
}
