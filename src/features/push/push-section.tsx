"use client";
import { Bell, BellOff, BellRing, Copy, Send, Share, SquarePlus, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { Tag } from "@/components/ui/tag";
import { useUser } from "@/components/user-provider";
import { formatDate } from "@/lib/dates";
import { PUSH_KIND_INFO, type PushPlatform } from "@/lib/push";
import type { PushDeviceDto } from "@/lib/types";
import { usePush } from "./use-push";

function Note({ tone = "soft", children }: { tone?: "soft" | "warn"; children: ReactNode }) {
  return <div className={tone === "warn" ? "rounded-2xl bg-warn-bg px-4 py-3 text-[14.5px] text-warn" : "rounded-2xl bg-soft px-4 py-3 text-[14.5px] text-mut"}>{children}</div>;
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="accent-bg grid size-7 shrink-0 place-items-center rounded-full text-[13.5px] font-semibold text-white">{n}</span>
      <span className="pt-0.5 text-[15px] leading-relaxed">{children}</span>
    </li>
  );
}

const Key = ({ children }: { children: ReactNode }) => <b className="inline-flex items-center gap-1 rounded-lg bg-white px-1.5 py-0.5 font-semibold text-strong ring-1 ring-line">{children}</b>;

/** iPhone mở bằng Safari: chỉ app đã thêm vào Màn hình chính mới nhận được thông báo (iOS 16.4 trở lên). */
function IosInstall() {
  return (
    <div className="grid gap-3 rounded-2xl bg-tint px-4 py-3.5">
      <b className="text-[15.5px] text-strong">Thêm app vào Màn hình chính trước</b>
      <p className="text-[14.5px] text-mut">Trên iPhone, chỉ app đã thêm vào Màn hình chính mới nhận được thông báo. Làm một lần là xong:</p>
      <ol className="grid gap-2.5">
        <Step n={1}>Bấm nút <Key><Share aria-hidden className="size-4" />Chia sẻ</Key> ở thanh dưới của Safari (iPad: góc trên bên phải).</Step>
        <Step n={2}>Kéo xuống, chọn <Key><SquarePlus aria-hidden className="size-4" />Thêm vào MH chính</Key> rồi bấm <b>Thêm</b>.</Step>
        <Step n={3}>Mở app <b>Chi Tiêu</b> từ biểu tượng mới trên màn hình chính, đăng nhập.</Step>
        <Step n={4}>Vào <b>Cài đặt</b> trong app, bấm <b>Bật thông báo trên máy này</b>, chọn <b>Cho phép</b>.</Step>
      </ol>
      <small className="text-[13.5px] text-mut">Cần iOS 16.4 trở lên (Cài đặt → Cài đặt chung → Giới thiệu). Không thấy nút Chia sẻ thì bạn mở trang này bằng Safari.</small>
    </div>
  );
}

/** Đang mở trong Zalo, Facebook...: trình duyệt bên trong các app này không bật thông báo được. */
function InAppBrowser({ app, ios }: { app: string; ios: boolean }) {
  const toast = useToast();
  const copy = () => void navigator.clipboard.writeText(location.origin).then(() => toast("Đã chép link, dán vào trình duyệt nhé", "success"));
  return (
    <Note tone="warn">
      <p>Bạn đang mở trong {app}, nên chưa bật thông báo được. Bấm nút <b>⋯</b> ở góc màn hình, chọn <b>Mở bằng trình duyệt</b> ({ios ? "Safari" : "Chrome"}), hoặc chép link rồi dán vào {ios ? "Safari" : "Chrome"}.</p>
      <Button size="sm" variant="light" className="mt-2.5" onClick={copy}><Copy aria-hidden />Chép link</Button>
    </Note>
  );
}

/** Đã chặn thông báo: trình duyệt không cho hỏi lại, phải mở cài đặt của máy. */
function Blocked({ platform }: { platform: PushPlatform }) {
  const how = platform.ios
    ? <>Mở <b>Cài đặt</b> của iPhone → <b>Thông báo</b> → <b>Chi Tiêu</b> → bật <b>Cho phép thông báo</b>.</>
    : platform.android
      ? <>Bấm giữ biểu tượng app → <b>Thông tin ứng dụng</b> → <b>Thông báo</b> → bật. Đang mở bằng Chrome thì bấm biểu tượng cạnh thanh địa chỉ → <b>Quyền</b> → <b>Thông báo</b> → <b>Cho phép</b>.</>
      : <>Bấm biểu tượng cạnh thanh địa chỉ → <b>Thông báo</b> → <b>Cho phép</b>, rồi tải lại trang.</>;
  return <Note tone="warn"><p className="font-medium">Bạn đã chặn thông báo của app trên máy này.</p><p className="mt-1">Để bật lại: {how}</p></Note>;
}

function DeviceRow({ device, here, onRemove }: { device: PushDeviceDto; here: boolean; onRemove: () => void }) {
  return (
    <li className="flex items-center gap-3 border-t border-line py-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-primary"><Bell aria-hidden className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <b className="flex items-center gap-2 font-medium">{device.label}{here && <Tag tone="good">Máy này</Tag>}</b>
        <small className="block text-[13.5px] text-mut">Bật {formatDate(device.createdAt.slice(0, 10))}{device.lastSentAt && ` · gửi gần nhất ${formatDate(device.lastSentAt.slice(0, 10))}`}</small>
      </span>
      <button type="button" aria-label={`Bỏ ${device.label}`} onClick={onRemove}
        className="grid size-10 place-items-center rounded-xl text-mut hover:bg-danger-bg hover:text-danger"><Trash2 aria-hidden className="size-[18px]" /></button>
    </li>
  );
}

/**
 * Cài đặt: bật thông báo đẩy trên máy này, chọn loại thông báo, xem các máy đã bật.
 * Android (Chrome) và máy tính nhận được cả khi đã tắt app. iPhone phải thêm app vào Màn hình chính (iOS 16.4+) rồi bật từ trong app đó.
 */
export function PushSection() {
  const user = useUser();
  const { status, platform, permission, here, hereHash, busy, enable, disable, test, setKind, removeDevice } = usePush();
  const data = status.data;

  let body: ReactNode = null;
  if (user.impersonator) body = <Note>Đang xem app hộ người dùng nên không bật thông báo ở đây.</Note>;
  else if (!platform) body = null;
  else if (platform.inApp) body = <InAppBrowser app={platform.inApp} ios={platform.ios} />;
  else if (platform.ios && !platform.standalone) body = <IosInstall />;
  else if (!platform.supported) body = <Note>Trình duyệt này chưa nhận được thông báo. {platform.ios ? "iPhone cần iOS 16.4 trở lên." : "Trên Android bạn mở bằng Chrome."}</Note>;
  else if (permission === "denied") body = <Blocked platform={platform} />;
  else if (here) {
    body = (
      <div className="grid gap-3">
        <p className="flex items-center gap-2 text-[15px] font-medium text-good"><BellRing aria-hidden className="size-5" />Máy này đang nhận thông báo</p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="light" disabled={busy !== null} onClick={() => void test()}><Send aria-hidden />{busy === "test" ? "Đang gửi…" : "Gửi thử"}</Button>
          <Button variant="ghost" disabled={busy !== null} onClick={() => void disable()}><BellOff aria-hidden />{busy === "disable" ? "Đang tắt…" : "Tắt trên máy này"}</Button>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="grid gap-2.5">
        <Button className="justify-self-start" disabled={!data || busy !== null} onClick={() => void enable()}><Bell aria-hidden />{busy === "enable" ? "Đang bật…" : "Bật thông báo trên máy này"}</Button>
        {platform.android && !platform.standalone && <small className="text-[13.5px] text-mut">Mẹo: trong Chrome bấm <b>⋮</b> → <b>Thêm vào màn hình chính</b> để mở app nhanh như app thường.</small>}
      </div>
    );
  }

  return (
    <section className="grid gap-3">
      <div>
        <h2>Thông báo</h2>
        <p className="mt-1 text-[14.5px] text-mut">Nhắc ghi sổ, báo sắp vượt ngân sách, nợ đến hạn… hiện trên màn hình điện thoại, kể cả khi đã tắt app.</p>
      </div>
      {body}
      {data && (
        <div className="grid gap-1">
          <b className="text-[14.5px] text-mut">Báo cho tôi khi</b>
          <ul className="grid">
            {data.kinds.map(({ kind, on }) => (
              <li key={kind}>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl px-1 py-2 hover:bg-soft">
                  <input type="checkbox" checked={on} onChange={(e) => void setKind(kind, e.target.checked)} className="mt-1 size-5 shrink-0 accent-primary" />
                  <span><b className="block font-medium">{PUSH_KIND_INFO[kind].title}</b><small className="block text-[13.5px] text-mut">{PUSH_KIND_INFO[kind].text}</small></span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {data && data.devices.length > 0 && (
        <div>
          <b className="text-[14.5px] text-mut">Máy đã bật</b>
          <ul className="mt-1">{data.devices.map((d) => <DeviceRow key={d.id} device={d} here={d.endpointHash === hereHash} onRemove={() => void removeDevice(d.id)} />)}</ul>
        </div>
      )}
    </section>
  );
}
