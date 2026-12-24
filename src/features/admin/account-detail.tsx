"use client";
import { useQuery } from "@tanstack/react-query";
import { Cloud, Copy, Database, KeyRound } from "lucide-react";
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
import { accountHandle, PlaceTags } from "./account-tags";
import { AddKeyForm, KeyRow } from "./ai-keys-section";
import { CloudFields } from "./cloud-section";
import { Confirm, FromTo, StepHost } from "./confirm-step";
import { ImpersonateButton } from "./impersonate-button";
import { choiceText, emptiesText, imagesText, movedText, othersText, storeChoices, type MoveKind, type StoreChoice } from "./store-choices";

const NEW = "moi";
const useStoreMap = () => useQuery({ queryKey: ["store-map"], queryFn: () => api.get<StoreMap>("/admin/store-map") });

/** Ô "Chuyển sang": các kho có sẵn trên sơ đồ, kho đang dùng thì có chữ (đang dùng), dòng cuối là nhập kho mới. */
function StorePicker({ kind, label, choices, value, onChange, newText }: {
  kind: MoveKind; label: string; choices: StoreChoice[] | undefined; value: string; onChange: (v: string) => void; newText: string;
}) {
  const chosen = choices?.find((c) => c.node.id === value);
  return (
    <Select label={label} value={value} onChange={(e) => onChange(e.target.value)} disabled={!choices}
      hint={chosen ? othersText(chosen) : value === NEW ? undefined : kind === "db" ? "Chọn DB có sẵn, hoặc dòng cuối để dán link DB mới." : "Chọn Cloudinary có sẵn, hoặc dòng cuối để nhập khóa Cloudinary mới."}>
      <option value="">{choices ? "Chọn kho" : "Đang tải danh sách kho…"}</option>
      {choices?.map((c) => <option key={c.node.id} value={c.node.id} disabled={c.current}>{choiceText(c)}</option>)}
      <option value={NEW}>{newText}</option>
    </Select>
  );
}

const placeOf = (c: StoreChoice | undefined, kind: MoveKind): [string, string] => (c ? [c.node.name, c.sub] : [kind === "db" ? "DB 1" : "Ảnh 1", kind === "db" ? "DB chung" : "Cloudinary chung"]);

function DatabaseSection({ account, map }: { account: AccountDetail; map: StoreMap | undefined }) {
  const toast = useToast();
  const [pick, setPick] = useState("");
  const [dbUrl, setDbUrl] = useState("");
  const [asking, setAsking] = useState(false);
  const [leaveOld, setLeaveOld] = useState(false);
  const move = useAction((body: object) => api.put<{ moved: MoveSummary | null; recycled: boolean }>(`/admin/accounts/${account.id}/database`, body), {
    onDone: ({ moved, recycled }) => {
      toast(movedText(moved, recycled), "success");
      setAsking(false);
      setPick("");
      setDbUrl("");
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
  const ready = pick === NEW ? Boolean(dbUrl.trim()) : Boolean(chosen);
  const target = chosen ? `${chosen.node.name}` : "DB mới";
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
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (ready) setAsking(true); }}>
        <StorePicker kind="db" label="Chuyển sổ sang" choices={choices} value={pick} onChange={setPick} newText="+ DB mới: dán link" />
        {pick === NEW && (
          <Input label="Link DB mới" value={dbUrl} spellCheck={false} autoComplete="off" placeholder="mysql://tên:mật-khẩu@máy-chủ:4000/so_thu_chi"
            onChange={(e) => setDbUrl(e.target.value)} error={move.errorOf("dbUrl")}
            hint="TiDB Cloud: tạo Starter, bấm Connect, Generate Password, chép link. App tự tạo database và bảng." />
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button type="submit" disabled={!ready || move.pending}>{pick === NEW ? "Kiểm và chuyển sổ sang" : chosen ? `Chuyển sổ sang ${chosen.node.name}` : "Chuyển sổ"}</Button>
          {account.db.label && <Button variant="ghost" disabled={copying} onClick={copyLink}><Copy aria-hidden />{copying ? "Đang lấy…" : "Copy link để truy vấn"}</Button>}
        </div>
      </form>
      {asking && (
        <Confirm title="Chuyển sổ" action={`Chuyển sang ${target}`} pending={move.pending}
          onYes={() => move.run({ ...(chosen ? chosen.body : { dbUrl: dbUrl.trim() }), leaveOld })} onClose={() => setAsking(false)}>
          <FromTo icon={Database} from={placeOf(current, "db")} to={chosen ? [chosen.node.name, chosen.sub] : ["DB mới", "link vừa dán"]} />
          <p>
            Chép sổ của <b>{account.name}</b>{usage && ` (${usage.wallets} ví, ${usage.transactions} giao dịch, ${usage.debts} khoản nợ)`} sang {target}, đếm lại cho khớp
            rồi mới xóa ở {current?.node.name ?? "chỗ cũ"}. Lỗi giữa chừng thì sổ vẫn ở chỗ cũ.
          </p>
          {chosen && chosen.others.length > 0 && (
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

const EMPTY_CLOUD = { cloudName: "", apiKey: "", apiSecret: "" };

function ImagesSection({ account, map }: { account: AccountDetail; map: StoreMap | undefined }) {
  const toast = useToast();
  const [pick, setPick] = useState("");
  const [value, setValue] = useState(EMPTY_CLOUD);
  const [asking, setAsking] = useState(false);
  const move = useAction((body: object) => api.put<{ images: ImageMoveSummary }>(`/admin/accounts/${account.id}/images`, body), {
    onDone: ({ images }) => {
      toast(imagesText(images), "success");
      setAsking(false);
      setPick("");
      setValue(EMPTY_CLOUD);
    },
  });
  const choices = map && storeChoices(map, "images", account.id);
  const current = choices?.find((c) => c.current);
  const chosen = choices?.find((c) => c.node.id === pick);
  const photos = account.usage?.photos;
  const ready = pick === NEW ? Boolean(value.cloudName.trim() && value.apiKey.trim()) : Boolean(chosen);
  const target = chosen ? chosen.node.name : `Cloudinary ${value.cloudName}`;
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
      <form noValidate data-plain className="mt-3.5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (ready) setAsking(true); }}>
        <StorePicker kind="images" label="Chuyển ảnh sang" choices={choices} value={pick} onChange={setPick} newText="+ Cloudinary mới: nhập khóa" />
        {pick === NEW && (
          <>
            <CloudFields value={value} onChange={setValue} hasSecret={false} errorOf={move.errorOf} />
            <p className="text-[14px] text-mut">Lấy ở cloudinary.com, mục Settings, API Keys. App kiểm thử với Cloudinary rồi mới chuyển ảnh.</p>
          </>
        )}
        <div><Button type="submit" disabled={!ready || move.pending}>{pick === NEW ? "Kiểm và chuyển ảnh sang" : chosen ? `Chuyển ảnh sang ${chosen.node.name}` : "Chuyển ảnh"}</Button></div>
      </form>
      {asking && (
        <Confirm title="Chuyển ảnh" action={`Chuyển sang ${target}`} pending={move.pending}
          onYes={() => move.run(chosen ? chosen.body : value)} onClose={() => setAsking(false)}>
          <FromTo icon={Cloud} from={placeOf(current, "images")} to={chosen ? [chosen.node.name, chosen.sub] : ["Cloudinary mới", value.cloudName]} />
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

type Tab = "stores" | "keys" | "profile";
const TABS = [["stores", "Kho lưu"], ["keys", "Khóa AI"], ["profile", "Hồ sơ"]] as const;

/**
 * Modal một người dùng, mở từ danh sách Người dùng hoặc từ modal một kho. Ba tab cho đỡ dài.
 * Bước xác nhận chuyển kho hiện ngay trong modal (StepHost), không bật hộp thứ hai.
 */
export function AccountModal({ id, onClose }: { id: number; onClose: () => void }) {
  const account = useAccount(id);
  const map = useStoreMap();
  const [tab, setTab] = useState<Tab>("stores");
  const a = account.data;
  return (
    <ActionSheet title={a?.name ?? "Người dùng"} wide onClose={onClose}>
      {!a ? (
        account.error ? <LoadError error={account.error} onRetry={account.refetch} /> : <Loading rows={5} />
      ) : (
        <StepHost>
          <div className="grid gap-4">
            <p className="text-[14.5px] text-mut">{subtitleOf(a)}</p>
            <div className="flex flex-wrap items-center justify-between gap-2.5"><PlaceTags account={a} /><ImpersonateButton id={a.id} name={a.name} /></div>
            <Segmented label="Phần cần xem" value={tab} options={TABS} onChange={setTab} />
            <div className="grid divide-y divide-line *:py-5 *:first:pt-1 *:last:pb-0">
              {tab === "stores" && <><DatabaseSection account={a} map={map.data} /><ImagesSection account={a} map={map.data} /></>}
              {tab === "keys" && <KeysSection account={a} />}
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
          <section className="grid gap-3"><PlaceTags account={a} /><NoteSection key={a.note} account={a} /></section>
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
        </>
      )}
    </Page>
  );
}
