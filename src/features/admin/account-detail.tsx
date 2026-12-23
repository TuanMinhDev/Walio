"use client";
import { useQuery } from "@tanstack/react-query";
import { Cloud, Database, KeyRound } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { LoadError, Loading } from "@/components/ui/empty";
import { Input, PasswordInput } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import type { AccountDetail, ImageMoveSummary, MoveSummary } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { accountHandle, PlaceTags } from "./accounts-screen";
import { AddKeyForm, KeyRow } from "./ai-keys-section";
import { CloudFields } from "./cloud-section";
import { ImpersonateButton } from "./impersonate-button";

const movedText = (m: MoveSummary | null) =>
  m ? `Đã chuyển ${m.wallets} ví, ${m.transactions} giao dịch, ${m.budgets} ngân sách, ${m.categories} danh mục riêng, ${m.debts} khoản nợ.` : "Bắt đầu sổ mới, dữ liệu cũ để nguyên ở chỗ cũ.";
const imagesText = (r: ImageMoveSummary) =>
  `Đã chép ${r.moved} ảnh sang chỗ mới.${r.leftBehind ? ` ${r.leftBehind} ảnh cũ chưa xóa được ở Cloudinary cũ (không có khóa của nó), bạn tự xóa nếu cần.` : ""}`;

/** Hộp xác nhận trước khi chuyển: nói rõ chuyển gì, từ đâu sang đâu. */
function Confirm({ title, children, action, pending, onYes, onClose }: {
  title: string; children: ReactNode; action: string; pending: boolean; onYes: () => void; onClose: () => void;
}) {
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="grid gap-3 text-[15px]">{children}</div>
      <div className="flex flex-wrap gap-2.5">
        <Button disabled={pending} onClick={onYes}>{pending ? "Đang chuyển, có thể mất vài phút…" : action}</Button>
        <Button variant="ghost" disabled={pending} onClick={onClose}>Thôi</Button>
      </div>
    </Dialog>
  );
}

function DatabaseSection({ account }: { account: AccountDetail }) {
  const toast = useToast();
  const [dbUrl, setDbUrl] = useState("");
  const [asking, setAsking] = useState<null | "link" | "shared">(null);
  const [leaveOld, setLeaveOld] = useState(false);
  const move = useAction((body: { dbUrl: string; leaveOld: boolean }) => api.put<{ moved: MoveSummary | null }>(`/admin/accounts/${account.id}/database`, body), {
    onDone: ({ moved }) => {
      toast(movedText(moved));
      setAsking(null);
      setDbUrl("");
      setLeaveOld(false);
    },
  });
  const where = account.db.label ? `DB riêng ${account.db.label}` : "DB chung trong .env";
  const usage = account.usage;
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><Database aria-hidden className="size-5 text-primary" />Kho dữ liệu</span>}>
        {account.db.label ? <Tag tone="tint">DB riêng</Tag> : <Tag tone="mut">DB chung</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Sổ đang ở <b className="text-ink">{where}</b>.
        {usage && ` Có ${usage.wallets} ví, ${usage.transactions} giao dịch, ${usage.photos} ảnh, ${usage.debts} khoản nợ.`}
      </p>
      {account.usageError && <p className="mt-2 rounded-xl bg-danger-bg px-3.5 py-2.5 text-[14.5px] text-danger">{account.usageError}</p>}
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (dbUrl.trim()) setAsking("link"); }}>
        <Input label={account.db.label ? "Chuyển sang link DB khác" : "Link DB riêng"} value={dbUrl} spellCheck={false} autoComplete="off"
          placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi" onChange={(e) => setDbUrl(e.target.value)} error={move.errorOf("dbUrl")}
          hint="TiDB Cloud: tạo Starter, bấm Connect, Generate Password, chép link. App tự tạo database và bảng." />
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={!dbUrl.trim() || move.pending}>Kiểm và chuyển sổ sang</Button>
          {account.db.label && <Button variant="ghost" disabled={move.pending} onClick={() => setAsking("shared")}>Đưa sổ về DB chung</Button>}
        </div>
      </form>
      {asking && (
        <Confirm title="Chuyển sổ" action={asking === "shared" ? "Đưa về DB chung" : "Kiểm và chuyển"} pending={move.pending}
          onYes={() => move.run({ dbUrl: asking === "shared" ? "" : dbUrl.trim(), leaveOld })} onClose={() => setAsking(null)}>
          <p>
            Chép sổ của <b>{account.name}</b> từ {where} sang {asking === "shared" ? "DB chung trong .env" : "DB mới"}, đếm lại cho khớp rồi mới xóa ở chỗ cũ.
            Lỗi giữa chừng thì sổ vẫn ở chỗ cũ.
          </p>
          <p className="text-mut">Nên làm lúc người này không ghi sổ. Ảnh không đổi chỗ, vẫn ở Cloudinary đang dùng.</p>
          <label className="flex items-start gap-3 rounded-xl bg-soft px-3.5 py-3">
            <input type="checkbox" checked={leaveOld} onChange={(e) => setLeaveOld(e.target.checked)} className="mt-1 size-5 accent-primary" />
            <span>Không chép dữ liệu, bắt đầu sổ mới ở chỗ mới. <span className="text-mut">Chỉ chọn khi chỗ cũ đã hỏng, dữ liệu cũ để nguyên ở đó.</span></span>
          </label>
        </Confirm>
      )}
    </section>
  );
}

function ImagesSection({ account }: { account: AccountDetail }) {
  const toast = useToast();
  const [value, setValue] = useState({ cloudName: account.images.name ?? "", apiKey: account.cloudKey ?? "", apiSecret: "" });
  const [asking, setAsking] = useState<null | "own" | "shared">(null);
  const move = useAction((body: object) => api.put<{ images: ImageMoveSummary }>(`/admin/accounts/${account.id}/images`, body), {
    onDone: ({ images }) => {
      toast(imagesText(images));
      setAsking(null);
    },
  });
  const shared = account.images.sharedName ? `Cloudinary chung (${account.images.sharedName})` : "Cloudinary chung (admin chưa nhập)";
  const where = account.images.name ? `Cloudinary riêng ${account.images.name}` : shared;
  const photos = account.usage?.photos;
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><Cloud aria-hidden className="size-5 text-primary" />Kho ảnh</span>}>
        {account.images.name ? <Tag tone="tint">Cloudinary riêng</Tag> : <Tag tone="mut">Cloudinary chung</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">Ảnh đang ở <b className="text-ink">{where}</b>.{photos !== undefined && ` Có ${photos} ảnh.`}</p>
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); setAsking("own"); }}>
        <CloudFields value={value} onChange={setValue} hasSecret={Boolean(account.images.name)} errorOf={move.errorOf} />
        <p className="text-[14px] text-mut">Lấy ở cloudinary.com, mục Settings, API Keys. App kiểm thử với Cloudinary rồi mới chuyển ảnh.</p>
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={!value.cloudName.trim() || !value.apiKey.trim() || move.pending}>Kiểm và chuyển ảnh sang</Button>
          {account.images.name && <Button variant="ghost" disabled={move.pending} onClick={() => setAsking("shared")}>Về Cloudinary chung</Button>}
        </div>
      </form>
      {asking && (
        <Confirm title="Chuyển ảnh" action={asking === "shared" ? "Về Cloudinary chung" : "Kiểm và chuyển ảnh"} pending={move.pending}
          onYes={() => move.run(asking === "shared" ? { shared: true } : value)} onClose={() => setAsking(null)}>
          <p>
            Chép {photos ?? "mọi"} ảnh của <b>{account.name}</b> từ {where} sang {asking === "shared" ? shared : `Cloudinary ${value.cloudName}`},
            sửa link trong sổ, rồi xóa ảnh ở chỗ cũ.
          </p>
          <p className="text-mut">Một ảnh chép lỗi thì hủy cả lượt, ảnh vẫn ở chỗ cũ.</p>
        </Confirm>
      )}
    </section>
  );
}

function KeysSection({ account }: { account: AccountDetail }) {
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><KeyRound aria-hidden className="size-5 text-primary" />Khóa AI riêng</span>}>
        {account.keys.length ? <Tag tone={account.ai.ready ? "good" : "warn"}>{account.ai.ready}/{account.ai.own} dùng được</Tag> : <Tag tone="mut">Dùng khóa chung</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Chưa có khóa riêng thì tài khoản dùng nhóm khóa chung. Có khóa riêng thì chỉ dùng nhóm này theo thứ tự từ trên xuống, khóa hết lượt thì
        sang khóa kế tiếp; hết cả nhóm thì AI của tài khoản này tạm dừng tới khi có lượt lại, không dùng sang khóa chung.
      </p>
      {account.keys.length > 0 && <ul className="mt-2 divide-y divide-line">{account.keys.map((k, i) => <KeyRow key={k.id} k={k} order={i + 1} />)}</ul>}
      <div className="mt-3"><AddKeyForm count={account.keys.length} endpoint={`/admin/accounts/${account.id}/ai-keys`} /></div>
    </section>
  );
}

function NoteSection({ account }: { account: AccountDetail }) {
  const [note, setNote] = useState(account.note);
  const save = useAction(() => api.patch(`/admin/accounts/${account.id}`, { note }), { done: "Đã lưu ghi chú" });
  return (
    <form noValidate className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <Input label="Ghi chú của admin" value={note} maxLength={255} placeholder="Ví dụ: TiDB của An, tạo bằng Gmail an@…" onChange={(e) => setNote(e.target.value)} error={save.errorOf("note")} />
      <Button type="submit" variant="ghost" className="mt-7" disabled={save.pending || note.trim() === account.note}>Lưu</Button>
    </form>
  );
}

const GENDER = { male: "Nam", female: "Nữ" } as const;

/** Thông tin người dùng tự điền: để admin nhận ra ai đang nhắn Zalo xin lại mật khẩu. */
function ProfileSection({ account }: { account: AccountDetail }) {
  const rows: [string, string][] = [
    ["Số điện thoại", account.phone ?? "Chưa có"],
    ["Email", account.email ?? "Chưa có"],
    ["Ngày sinh", account.birthday ? formatDate(account.birthday) : "Chưa có"],
    ["Giới tính", account.gender ? GENDER[account.gender] : "Chưa có"],
    ...(account.username ? [["Tên đăng nhập", account.username] as [string, string]] : []),
  ];
  return (
    <section>
      <h2>Hồ sơ</h2>
      <dl className="mt-2 text-[15px]">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-t border-line py-2.5 first:border-0"><dt className="text-mut">{k}</dt><dd className="min-w-0 truncate font-medium">{v}</dd></div>)}
      </dl>
    </section>
  );
}

const EMPTY_PASSWORD = { password: "", confirmPassword: "" };

/** Người dùng quên mật khẩu: admin đặt mật khẩu mới, không cần mật khẩu cũ. Người đó bị đăng xuất khỏi mọi máy. */
function ResetPasswordSection({ account }: { account: AccountDetail }) {
  const [form, setForm] = useState(EMPTY_PASSWORD);
  const save = useAction(() => api.post(`/admin/accounts/${account.id}/password`, form), {
    done: `Đã đặt mật khẩu mới cho ${account.name}. Gửi mật khẩu này cho họ qua Zalo.`,
    onDone: () => setForm(EMPTY_PASSWORD),
  });
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <div>
        <h2>Đặt lại mật khẩu</h2>
        <p className="mt-1 text-[14.5px] text-mut">Không cần mật khẩu cũ. {account.name} sẽ bị đăng xuất khỏi mọi máy và đăng nhập lại bằng mật khẩu mới.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordInput label="Mật khẩu mới" autoComplete="new-password" hint="Ít nhất 8 ký tự" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={save.errorOf("password")} />
        <PasswordInput label="Nhập lại mật khẩu" autoComplete="new-password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} error={save.errorOf("confirmPassword")} />
      </div>
      <Button type="submit" variant="ghost" className="justify-self-start" disabled={save.pending || !form.password || !form.confirmPassword}>{save.pending ? "Đang lưu…" : "Đặt mật khẩu mới"}</Button>
    </form>
  );
}

/** Một tài khoản: gán hoặc chuyển DB, Cloudinary, nhóm khóa AI riêng. */
export function AccountDetailScreen({ id }: { id: number }) {
  const account = useQuery({ queryKey: ["account", id], queryFn: () => api.get<AccountDetail>(`/admin/accounts/${id}`) });
  const a = account.data;
  return (
    <Page title={a?.name ?? "Tài khoản"} subtitle={a ? `${accountHandle(a)} · đăng ký ${formatDate(a.createdAt.slice(0, 10))}` : "Đang tải"}>
      {!a ? (
        account.error ? <LoadError error={account.error} onRetry={account.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <section className="grid gap-3"><PlaceTags account={a} /><NoteSection key={a.note} account={a} /></section>
          <section className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            <div className="min-w-0">
              <h2>Kiểm tra bằng tài khoản của họ</h2>
              <p className="mt-1 text-[14.5px] text-mut">Mở app đúng như {a.name} đang thấy. Thao tác gì cũng lưu vào tài khoản của họ, nên bấm Thoát trên thanh báo khi xong.</p>
            </div>
            <ImpersonateButton id={a.id} name={a.name} />
          </section>
          <Columns className="xl:grid-cols-2"><ProfileSection account={a} /><ResetPasswordSection account={a} /></Columns>
          <Columns className="xl:grid-cols-2">
            <div className="grid gap-4 md:gap-5">
              <DatabaseSection account={a} />
              <ImagesSection key={`${a.images.name}-${a.cloudKey}`} account={a} />
            </div>
            <KeysSection account={a} />
          </Columns>
        </>
      )}
    </Page>
  );
}
