"use client";
import { useQuery } from "@tanstack/react-query";
import { Cloud, Database, Trash2, UserRound } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { Tag, Tile } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import type { MoveSummary, StoreDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { CloudFields } from "./cloud-section";

const movedText = (m: MoveSummary | null) =>
  m && (m.wallets || m.transactions) ? ` Đã chuyển ${m.wallets} ví, ${m.categories} danh mục riêng, ${m.transactions} giao dịch, ${m.budgets} ngân sách.` : "";

const EMPTY_CLOUD = { cloudName: "", apiKey: "", apiSecret: "" };

function AddStoreForm() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [dbUrl, setDbUrl] = useState("");
  const [note, setNote] = useState("");
  const [cloud, setCloud] = useState(EMPTY_CLOUD);
  const add = useAction(
    () => api.post<{ store: StoreDto; moved: MoveSummary | null }>("/admin/stores", { email, dbUrl, note, cloudName: cloud.cloudName, cloudKey: cloud.apiKey, cloudSecret: cloud.apiSecret }),
    {
      onDone: ({ store, moved }) => {
        toast(`Đã gán kho cho ${store.email}.${movedText(moved)}`);
        setEmail("");
        setDbUrl("");
        setNote("");
        setCloud(EMPTY_CLOUD);
      },
    },
  );
  return (
    <form noValidate className="grid gap-3.5" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
      <h2>Gán kho cho một email</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Email của tài khoản" type="email" value={email} autoComplete="off" onChange={(e) => setEmail(e.target.value)} error={add.errorOf("email")}
          hint="Gán trước khi người đó đăng ký cũng được" />
        <Input label="Ghi chú" value={note} maxLength={255} placeholder="Ví dụ: TiDB của An" onChange={(e) => setNote(e.target.value)} />
      </div>
      <Input label="Link DB MySQL của người đó" value={dbUrl} autoComplete="off" spellCheck={false} placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi"
        onChange={(e) => setDbUrl(e.target.value)} error={add.errorOf("dbUrl")}
        hint="TiDB Cloud: tạo Starter bằng Gmail của người đó, bấm Connect, Generate Password, chép link. App tự tạo database và bảng." />
      <details className="rounded-2xl bg-soft px-4 py-3">
        <summary className="font-semibold">Cloudinary riêng (không bắt buộc)</summary>
        <p className="mt-1 mb-3 text-[14px] text-mut">Để trống cả ba ô thì ảnh hóa đơn của người này lưu vào Cloudinary chung.</p>
        <CloudFields value={cloud} onChange={setCloud} hasSecret={false} errorOf={add.errorOf} />
      </details>
      <Button type="submit" className="justify-self-start" disabled={add.pending || !email || !dbUrl}>
        {add.pending ? "Đang dựng bảng và chuyển dữ liệu…" : "Kiểm và gán kho"}
      </Button>
    </form>
  );
}

function EditCloudDialog({ store, onClose }: { store: StoreDto; onClose: () => void }) {
  const [cloud, setCloud] = useState({ ...EMPTY_CLOUD, cloudName: store.cloudName ?? "" });
  const save = useAction((body: object) => api.patch(`/admin/stores/${store.id}`, body), { done: "Đã lưu Cloudinary của kho", onDone: onClose });
  return (
    <Dialog title={`Cloudinary của ${store.email}`} onClose={onClose}>
      <form noValidate data-plain className="grid gap-3" onSubmit={(e) => { e.preventDefault(); save.run({ cloudName: cloud.cloudName, cloudKey: cloud.apiKey, cloudSecret: cloud.apiSecret }); }}>
        <CloudFields value={cloud} onChange={setCloud} hasSecret={!!store.cloudName} errorOf={save.errorOf} />
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={save.pending}>Kiểm và lưu</Button>
          {store.cloudName && <Button variant="dangerGhost" disabled={save.pending} onClick={() => save.run({ clearCloud: true })}>Dùng Cloudinary chung</Button>}
        </div>
      </form>
    </Dialog>
  );
}

function RemoveDialog({ store, onClose }: { store: StoreDto; onClose: () => void }) {
  const toast = useToast();
  const remove = useAction((keep: boolean) => api.delete<{ moved: MoveSummary | null }>(`/admin/stores/${store.id}?keep=${keep ? 1 : 0}`), {
    onDone: ({ moved }) => {
      toast(`Đã gỡ kho của ${store.email}.${movedText(moved)}`);
      onClose();
    },
  });
  return (
    <Dialog title="Gỡ kho riêng" onClose={onClose}>
      <p>Sau khi gỡ, sổ của <b>{store.email}</b> nằm ở DB chung trong .env.</p>
      <div className="grid gap-2.5">
        <Button disabled={remove.pending} onClick={() => remove.run(false)}>{remove.pending ? "Đang chuyển…" : "Chuyển sổ về DB chung rồi gỡ"}</Button>
        <Button variant="dangerGhost" disabled={remove.pending} onClick={() => remove.run(true)}>Gỡ, để dữ liệu lại trong DB riêng</Button>
        <p className="text-[14px] text-mut">Chọn cách thứ hai khi DB riêng đã hỏng. Người đó sẽ bắt đầu một sổ trống.</p>
      </div>
    </Dialog>
  );
}

function StoreRow({ store }: { store: StoreDto }) {
  const [open, setOpen] = useState<null | "cloud" | "remove">(null);
  return (
    <li className="grid gap-2.5 py-3.5">
      <div className="flex items-start gap-3">
        <Tile><Database aria-hidden /></Tile>
        <div className="min-w-0 flex-1">
          <b className="block wrap-anywhere">{store.email}</b>
          <small className="block text-[13.5px] text-mut wrap-anywhere">{store.dbLabel}{store.note && ` · ${store.note}`} · gán ngày {formatDate(store.createdAt.slice(0, 10))}</small>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {store.accountName ? <Tag tone="good"><UserRound aria-hidden />{store.accountName}</Tag> : <Tag tone="mut">Chưa đăng ký</Tag>}
        <Tag tone={store.cloudName ? "tint" : "mut"}><Cloud aria-hidden />{store.cloudName ?? "Cloudinary chung"}</Tag>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen("cloud")}><Cloud aria-hidden />Cloudinary</Button>
        <Button size="sm" variant="dangerGhost" onClick={() => setOpen("remove")}><Trash2 aria-hidden />Gỡ kho</Button>
      </div>
      {open === "cloud" && <EditCloudDialog store={store} onClose={() => setOpen(null)} />}
      {open === "remove" && <RemoveDialog store={store} onClose={() => setOpen(null)} />}
    </li>
  );
}

/**
 * Admin gán cho từng email một DB và một Cloudinary riêng. Tài khoản luôn nằm ở DB trong .env,
 * còn sổ (ví, giao dịch, ngân sách) của email đã gán nằm ở DB riêng của họ.
 */
export function StoresScreen() {
  const stores = useQuery({ queryKey: ["stores"], queryFn: () => api.get<StoreDto[]>("/admin/stores") });
  return (
    <Page title="Kho dữ liệu" subtitle="Mỗi email một DB và Cloudinary riêng. Ai không được gán thì dùng kho chung trong .env">
      <div className="grid items-start gap-5 *:min-w-0 lg:gap-6 xl:grid-cols-[1fr_1.15fr]">
        <section>
          <h2>Đã gán</h2>
          <p className="mt-1 text-[14.5px] text-mut">
            Tài khoản (đăng nhập, mật khẩu) luôn ở DB trong .env. Ví, giao dịch, ngân sách và ảnh hóa đơn của các email dưới đây nằm ở kho riêng của họ.
            Người đăng ký bằng tên đăng nhập, không có email, luôn dùng kho chung.
          </p>
          {stores.data ? (
            stores.data.length ? (
              <ul className="mt-2 divide-y divide-line">{stores.data.map((s) => <StoreRow key={s.id} store={s} />)}</ul>
            ) : (
              <p className="mt-3 rounded-2xl bg-soft px-4 py-3 text-mut">Chưa gán kho riêng cho ai. Mọi người đang dùng kho chung.</p>
            )
          ) : (
            <p className="mt-3 text-mut">{stores.error?.message ?? "Đang tải…"}</p>
          )}
        </section>
        <AddStoreForm />
      </div>
    </Page>
  );
}
