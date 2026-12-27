"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Cloud, Copy, Database, KeyRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Columns, Page, SectionHead } from "@/components/page";
import { ActionSheet } from "@/components/ui/action-sheet";
import { Button } from "@/components/ui/button";
import { LoadError, Loading } from "@/components/ui/empty";
import { Input, PasswordInput, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Tag } from "@/components/ui/tag";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import type { AccountDetail, ImageMoveSummary, MoveSummary, StoreMap } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { AccountAiSection } from "./account-ai-section";
import { accountHandle, PlaceTags } from "./account-tags";
import { AddKeyForm, KeyRow } from "./ai-keys-section";
import { Confirm, FromTo, StepHost } from "./confirm-step";
import { ImpersonateButton } from "./impersonate-button";
import { choiceText, emptiesText, imagesText, movedText, othersText, storeChoices, type MoveKind, type StoreChoice } from "./store-choices";

export const useStoreMap = () => useQuery({ queryKey: ["store-map"], queryFn: () => api.get<StoreMap>("/admin/store-map") });

/**
 * Ô "Chuyển sang": mọi kho trong trang Kho DB hay Kho ảnh, kể cả kho chưa ai dùng; kho đang dùng thì có chữ (đang dùng).
 * Không dán link hay nhập khóa ở đây: kho mới thì thêm ở trang Kho rồi quay lại chọn.
 */
function StorePicker({ kind, label, choices, value, onChange }: {
  kind: MoveKind; label: string; choices: StoreChoice[] | undefined; value: string; onChange: (v: string) => void;
}) {
  const chosen = choices?.find((c) => c.node.id === value);
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} disabled={!choices}
      hint={chosen ? othersText(chosen) : kind === "db" ? "Chọn một DB trong Kho DB." : "Chọn một kho ảnh trong Kho ảnh."}>
      <option value="">{choices ? "Chọn kho" : "Đang tải danh sách kho…"}</option>
      {choices?.map((c) => <option key={c.node.id} value={c.node.id} disabled={c.current}>{choiceText(c)}</option>)}
    </Select>
  );
}

/** Dòng nhắc: cần kho mới thì thêm ở trang Kho. */
function AddElsewhere({ kind }: { kind: MoveKind }) {
  return (
    <p className="text-[14px] text-mut">
      Cần {kind === "db" ? "DB" : "kho ảnh"} mới?{" "}
      <Link href={kind === "db" ? "/quan-tri/kho-db" : "/quan-tri/kho-anh"} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
        Thêm ở {kind === "db" ? "Kho DB" : "Kho ảnh"}<ArrowRight aria-hidden className="size-4" />
      </Link>{" "}
      rồi quay lại chọn.
    </p>
  );
}

const placeOf = (c: StoreChoice | undefined, kind: MoveKind): [string, string] => (c ? [c.node.name, c.sub] : [kind === "db" ? "DB 1" : "Ảnh 1", kind === "db" ? "DB chung" : "Cloudinary chung"]);

function DatabaseSection({ account, map }: { account: AccountDetail; map: StoreMap | undefined }) {
  const toast = useToast();
  const [pick, setPick] = useState("");
  const [asking, setAsking] = useState(false);
  const [leaveOld, setLeaveOld] = useState(false);
  const move = useAction((body: object) => api.put<{ moved: MoveSummary | null; recycled: boolean }>(`/admin/accounts/${account.id}/database`, body), {
    onDone: ({ moved, recycled }) => {
      toast(movedText(moved, recycled), "success");
      setAsking(false);
      setPick("");
      setLeaveOld(false);
    },
  });
  const choices = map && storeChoices(map, "db", account.id);
  const current = choices?.find((c) => c.current);
  const chosen = choices?.find((c) => c.node.id === pick);
  const usage = account.usage;
  const [copying, setCopying] = useState(false);
  const copyLink = async () => {
    setCopying(true);
    try {
      const { link } = await api.get<{ link: string | null }>(`/admin/accounts/${account.id}/db-link`);
      if (!link) { toast("Tài khoản này đang dùng DB chung, không có link riêng."); return; }
      await navigator.clipboard.writeText(link);
      toast("Đã copy link kết nối DB của tài khoản này. Dán vào phần mềm xem DB để truy vấn.");
    } catch {
      toast("Chưa copy được link, thử lại.");
    } finally {
      setCopying(false);
    }
  };
  const target = chosen?.node.name ?? "";
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><Database aria-hidden className="size-5 text-primary" />Kho dữ liệu</span>}>
        {account.db.label ? <Tag tone="tint">DB riêng</Tag> : <Tag tone="mut">DB chung</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Sổ đang ở <b className="text-ink">{current ? `${current.node.name} · ${current.sub}` : account.db.label ? `DB riêng ${account.db.label}` : "DB chung"}</b>.
        {usage && ` Có ${usage.wallets} ví, ${usage.transactions} giao dịch, ${usage.photos} ảnh, ${usage.debts} khoản nợ.`}
      </p>
      {account.usageError && <p className="mt-2 rounded-xl bg-danger-bg px-3.5 py-2.5 text-[14.5px] text-danger">{account.usageError}</p>}
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (chosen) setAsking(true); }}>
        <StorePicker kind="db" label="Chuyển sổ sang" choices={choices} value={pick} onChange={setPick} />
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={!chosen || move.pending}>{chosen ? `Chuyển sổ sang ${chosen.node.name}` : "Chuyển sổ"}</Button>
          {account.db.label && <Button variant="ghost" disabled={copying} onClick={copyLink}><Copy aria-hidden />{copying ? "Đang lấy…" : "Copy link để truy vấn"}</Button>}
        </div>
        <AddElsewhere kind="db" />
      </form>
      {asking && chosen && (
        <Confirm title="Chuyển sổ" action={`Chuyển sang ${target}`} pending={move.pending}
          onYes={() => move.run({ ...chosen.body, leaveOld })} onClose={() => setAsking(false)}>
          <FromTo icon={Database} from={placeOf(current, "db")} to={[chosen.node.name, chosen.sub]} />
          <p>
            Chép sổ của <b>{account.name}</b>{usage && ` (${usage.wallets} ví, ${usage.transactions} giao dịch, ${usage.debts} khoản nợ)`} sang {target}, đếm lại cho khớp
            rồi mới xóa ở {current?.node.name ?? "chỗ cũ"}. Lỗi giữa chừng thì sổ vẫn ở chỗ cũ.
          </p>
          {chosen.others.length > 0 && (
            <p className="rounded-xl bg-tint px-3.5 py-2.5 text-[14.5px] text-strong">
              {chosen.node.name} đang có sổ của {chosen.others.length} người khác. Sổ của mỗi người vẫn tách riêng, không ai thấy sổ của ai.
            </p>
          )}
          {current && !current.node.shared && !current.others.length && !leaveOld && (
            <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-[14.5px] text-warn">{emptiesText(current.node.name)}</p>
          )}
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

function ImagesSection({ account, map }: { account: AccountDetail; map: StoreMap | undefined }) {
  const toast = useToast();
  const [pick, setPick] = useState("");
  const [asking, setAsking] = useState(false);
  const move = useAction((body: object) => api.put<{ images: ImageMoveSummary }>(`/admin/accounts/${account.id}/images`, body), {
    onDone: ({ images }) => {
      toast(imagesText(images), "success");
      setAsking(false);
      setPick("");
    },
  });
  const choices = map && storeChoices(map, "images", account.id);
  const current = choices?.find((c) => c.current);
  const chosen = choices?.find((c) => c.node.id === pick);
  const photos = account.usage?.photos;
  const target = chosen?.node.name ?? "";
  const shared = account.images.sharedName ? `Cloudinary chung (${account.images.sharedName})` : "Cloudinary chung (admin chưa nhập)";
  return (
    <section>
      <SectionHead title={<span className="flex items-center gap-2"><Cloud aria-hidden className="size-5 text-primary" />Kho ảnh</span>}>
        {account.images.name ? <Tag tone="tint">Cloudinary riêng</Tag> : <Tag tone="mut">Cloudinary chung</Tag>}
      </SectionHead>
      <p className="mt-1 text-[14.5px] text-mut">
        Ảnh đang ở <b className="text-ink">{current ? `${current.node.name} · ${current.sub}` : account.images.name ? `Cloudinary riêng ${account.images.name}` : shared}</b>.
        {photos !== undefined && ` Có ${photos} ảnh.`}
      </p>
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (chosen) setAsking(true); }}>
        <StorePicker kind="images" label="Chuyển ảnh sang" choices={choices} value={pick} onChange={setPick} />
        <div><Button type="submit" disabled={!chosen || move.pending}>{chosen ? `Chuyển ảnh sang ${chosen.node.name}` : "Chuyển ảnh"}</Button></div>
        <AddElsewhere kind="images" />
      </form>
      {asking && chosen && (
        <Confirm title="Chuyển ảnh" action={`Chuyển sang ${target}`} pending={move.pending}
          onYes={() => move.run(chosen.body)} onClose={() => setAsking(false)}>
          <FromTo icon={Cloud} from={placeOf(current, "images")} to={[chosen.node.name, chosen.sub]} />
          <p>Chép {photos ?? "mọi"} ảnh của <b>{account.name}</b> sang {target}, sửa link trong sổ, rồi xóa ảnh ở chỗ cũ.</p>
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

const useAccount = (id: number) => useQuery({ queryKey: ["account", id], queryFn: () => api.get<AccountDetail>(`/admin/accounts/${id}`) });
const subtitleOf = (a: AccountDetail) => `${accountHandle(a)} · đăng ký ${formatDate(a.createdAt.slice(0, 10))}`;

export type AccountTab = "stores" | "keys" | "ai" | "profile";
const TABS = [["stores", "Kho lưu"], ["keys", "Khóa AI"], ["ai", "Gói AI"], ["profile", "Hồ sơ"]] as const;

/**
 * Modal một người dùng, mở từ danh sách Người dùng, từ modal một kho, hoặc từ trang Gói AI (tab: mở sẵn tab Gói AI). Bốn tab cho đỡ dài.
 * Bước xác nhận chuyển kho hiện ngay trong modal (StepHost), không bật hộp thứ hai.
 */
export function AccountModal({ id, onClose, tab: firstTab = "stores" }: { id: number; onClose: () => void; tab?: AccountTab }) {
  const account = useAccount(id);
  const map = useStoreMap();
  const [tab, setTab] = useState<AccountTab>(firstTab);
  const a = account.data;
  return (
    <ActionSheet title={a?.name ?? "Người dùng"} wide onClose={onClose}>
      {!a ? (
        account.error ? <LoadError error={account.error} onRetry={account.refetch} /> : <Loading rows={5} />
      ) : (
        <StepHost>
          <div className="grid gap-4">
            <p className="text-[14.5px] text-mut">{subtitleOf(a)}</p>
            <div className="flex flex-wrap items-center justify-between gap-2.5"><PlaceTags account={a} map={map.data} /><ImpersonateButton id={a.id} name={a.name} /></div>
            <Segmented label="Phần cần xem" value={tab} options={TABS} onChange={setTab} />
            <div className="grid divide-y divide-line *:py-5 *:first:pt-1 *:last:pb-0">
              {tab === "stores" && <><DatabaseSection account={a} map={map.data} /><ImagesSection account={a} map={map.data} /></>}
              {tab === "keys" && <KeysSection account={a} />}
              {tab === "ai" && <AccountAiSection id={a.id} name={a.name} />}
              {tab === "profile" && <><ProfileSection account={a} /><NoteSection key={a.note} account={a} /><ResetPasswordSection account={a} /></>}
            </div>
          </div>
        </StepHost>
      )}
    </ActionSheet>
  );
}

/** Trang một người dùng, chỉ mở từ Sơ đồ: bày hết nội dung của modal ra một trang, không chia tab. */
export function AccountDetailScreen({ id }: { id: number }) {
  const account = useAccount(id);
  const map = useStoreMap();
  const a = account.data;
  return (
    <Page title={a?.name ?? "Người dùng"} subtitle={a ? subtitleOf(a) : "Đang tải"}>
      {!a ? (
        account.error ? <LoadError error={account.error} onRetry={account.refetch} /> : <Loading rows={6} />
      ) : (
        <>
          <section className="grid gap-3"><PlaceTags account={a} map={map.data} /><NoteSection key={a.note} account={a} /></section>
          <section className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
            <div className="min-w-0">
              <h2>Kiểm tra bằng tài khoản của họ</h2>
              <p className="mt-1 text-[14.5px] text-mut">Mở app đúng như {a.name} đang thấy. Thao tác gì cũng lưu vào tài khoản của họ, nên bấm Thoát trên thanh báo khi xong.</p>
            </div>
            <ImpersonateButton id={a.id} name={a.name} />
          </section>
          <Columns className="xl:grid-cols-2">
            <DatabaseSection account={a} map={map.data} />
            <ImagesSection account={a} map={map.data} />
          </Columns>
          <Columns className="xl:grid-cols-2"><KeysSection account={a} /><div className="grid gap-4 md:gap-5"><ProfileSection account={a} /><ResetPasswordSection account={a} /></div></Columns>
          <AccountAiSection id={a.id} name={a.name} />
        </>
      )}
    </Page>
  );
}
