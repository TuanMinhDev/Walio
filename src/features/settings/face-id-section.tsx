"use client";
import { useQuery } from "@tanstack/react-query";
import { ScanFace, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { canUseFaceId, ENABLED_KEY, enableFaceId, faceIdName, isCancelled } from "@/features/auth/face-id";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import type { PasskeyDto } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export const usePasskeys = () => useQuery({ queryKey: ["passkeys"], queryFn: () => api.get<PasskeyDto[]>("/auth/passkeys") });

/** Bật trên máy này. Hủy giữa chừng thì im lặng; lỗi khác thì báo. */
export function useEnableFaceId() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const { refetch } = usePasskeys();
  const run = async () => {
    setBusy(true);
    try {
      await enableFaceId();
      toast(`Đã bật đăng nhập bằng ${faceIdName()} trên máy này`);
      await refetch();
    } catch (e) {
      // Máy đã có khóa của tài khoản này (danh sách loại trừ lúc tạo khóa).
      if (e instanceof Error && e.name === "InvalidStateError") {
        localStorage.setItem(ENABLED_KEY, "1");
        toast("Máy này đã bật rồi");
      } else if (!isCancelled(e)) toast(e instanceof Error ? e.message : "Chưa bật được, bạn thử lại nhé", "error");
    } finally {
      setBusy(false);
    }
  };
  return { run, busy };
}

function Row({ item, onRemove }: { item: PasskeyDto; onRemove: () => void }) {
  const remove = useAction(() => api.delete(`/auth/passkeys/${encodeURIComponent(item.id)}`), { done: `Đã tắt trên ${item.deviceName}` });
  return (
    <li className="flex items-center gap-3 border-t border-line py-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-primary"><ScanFace aria-hidden className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <b className="block truncate font-medium">{item.deviceName || "Thiết bị"}</b>
        <small className="block text-[13.5px] text-mut">Bật {formatDate(item.createdAt.slice(0, 10))}{item.lastUsedAt && ` · dùng gần nhất ${formatDate(item.lastUsedAt.slice(0, 10))}`}</small>
      </span>
      <button type="button" aria-label={`Tắt trên ${item.deviceName}`} disabled={remove.pending}
        onClick={() => { localStorage.removeItem(ENABLED_KEY); onRemove(); remove.run(); }}
        className="grid size-10 place-items-center rounded-xl text-mut hover:bg-danger-bg hover:text-danger disabled:opacity-50"><Trash2 aria-hidden className="size-[18px]" /></button>
    </li>
  );
}

/** Cài đặt: bật đăng nhập bằng khuôn mặt trên máy này, xem và tắt các máy đã bật. */
export function FaceIdSection() {
  const [name, setName] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [here, setHere] = useState(false);
  const { data } = usePasskeys();
  const enable = useEnableFaceId();
  useEffect(() => {
    void canUseFaceId().then((ok) => {
      setSupported(ok);
      setName(faceIdName());
      setHere(localStorage.getItem(ENABLED_KEY) === "1");
    });
  }, []);
  return (
    <section className="grid gap-3">
      <div>
        <h2>Đăng nhập bằng khuôn mặt</h2>
        <p className="mt-1 text-[14.5px] text-mut">Bật rồi thì lần sau chỉ cần nhìn vào máy (Face ID) hoặc chạm vân tay là vào app, không phải gõ mật khẩu.</p>
      </div>
      {supported === false && <p className="rounded-2xl bg-soft px-4 py-3 text-[14.5px] text-mut">Máy hoặc trình duyệt này chưa hỗ trợ. Trên iPhone, bạn mở bằng Safari hoặc app đã ghim ra màn hình chính.</p>}
      {supported && (here && data?.length ? (
        <p className="flex items-center gap-2 text-[15px] font-medium text-good"><ScanFace aria-hidden className="size-5" />Máy này đã bật {name}</p>
      ) : (
        <Button disabled={enable.busy} onClick={() => void enable.run().then(() => setHere(localStorage.getItem(ENABLED_KEY) === "1"))} className="justify-self-start">
          <ScanFace aria-hidden />{enable.busy ? "Đang bật…" : `Bật ${name} trên máy này`}
        </Button>
      ))}
      {data && data.length > 0 && <ul className="text-[15px]">{data.map((item) => <Row key={item.id} item={item} onRemove={() => setHere(false)} />)}</ul>}
    </section>
  );
}
