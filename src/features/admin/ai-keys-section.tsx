"use client";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Power, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Tag, Tile } from "@/components/ui/tag";
import { api } from "@/lib/api";
import type { AiKeyDto, AiModelOption, AiSettings } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const when = (iso: string) => new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });

function StateTag({ k }: { k: AiKeyDto }) {
  if (k.state === "ready") return <Tag tone="good">Dùng được</Tag>;
  if (k.state === "resting") return <Tag tone="warn">Hết lượt tới {when(k.cooldownUntil!)}</Tag>;
  if (k.state === "invalid") return <Tag tone="danger">Khóa lỗi</Tag>;
  return <Tag tone="mut">Đã tắt</Tag>;
}

export function KeyRow({ k, order }: { k: AiKeyDto; order: number }) {
  const [asking, setAsking] = useState(false);
  const patch = useAction((body: object) => api.patch(`/admin/ai-keys/${k.id}`, body), { done: "Đã cập nhật khóa" });
  const remove = useAction(() => api.delete(`/admin/ai-keys/${k.id}`), { done: "Đã xóa khóa" });
  return (
    <li className="grid gap-2.5 py-3.5">
      <div className="flex items-center gap-3">
        <Tile tone={k.state === "ready" ? "good" : k.state === "resting" ? "warn" : k.state === "invalid" ? "danger" : "mut"}><KeyRound aria-hidden /></Tile>
        <div className="min-w-0 flex-1">
          <b className="block truncate">{order}. {k.label} <span className="font-normal text-mut">{k.hint}</span></b>
          <small className="block text-[13.5px] text-mut">Đã dùng {k.useCount} lần{k.lastUsedAt ? `, lần cuối ${when(k.lastUsedAt)}` : ""}</small>
        </div>
        <StateTag k={k} />
      </div>
      {k.lastError && k.state !== "ready" && <p className="rounded-xl bg-soft px-3 py-2 text-[13.5px] text-mut wrap-anywhere">{k.lastError}</p>}
      <div className="flex flex-wrap gap-2">
        {asking ? (
          <>
            <Button size="sm" variant="danger" disabled={remove.pending} onClick={() => remove.run()}>Xóa hẳn khóa này</Button>
            <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>Giữ lại</Button>
          </>
        ) : (
          <>
            {(k.state === "resting" || k.state === "invalid") && (
              <Button size="sm" variant="ghost" disabled={patch.pending} onClick={() => patch.run({ reset: true })}><RotateCcw aria-hidden />Thử lại ngay</Button>
            )}
            <Button size="sm" variant="ghost" disabled={patch.pending} onClick={() => patch.run({ isActive: !k.isActive })}><Power aria-hidden />{k.isActive ? "Tắt" : "Bật"}</Button>
            <Button size="sm" variant="dangerGhost" onClick={() => setAsking(true)}><Trash2 aria-hidden />Xóa</Button>
          </>
        )}
      </div>
    </li>
  );
}

/** endpoint: nơi thêm khóa, mặc định nhóm khóa chung; nhóm khóa riêng của tài khoản dùng /admin/accounts/[id]/ai-keys. */
export function AddKeyForm({ count, endpoint = "/admin/ai-keys" }: { count: number; endpoint?: string }) {
  const [label, setLabel] = useState("");
  const [key, setKey] = useState("");
  const add = useAction(() => api.post(endpoint, { label, key }), {
    done: "Đã thêm khóa",
    onDone: () => {
      setLabel("");
      setKey("");
    },
  });
  return (
    <form noValidate data-plain className="grid gap-3 rounded-2xl bg-soft p-4" onSubmit={(e) => { e.preventDefault(); add.run(); }}>
      <h3 className="font-semibold">Thêm khóa</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
        <Input label="Tên gợi nhớ" value={label} maxLength={60} placeholder={`Khóa ${count + 1}`} onChange={(e) => setLabel(e.target.value)} />
        <Input label="Khóa Gemini" type="password" autoComplete="off" spellCheck={false} value={key} placeholder="AIza…" onChange={(e) => setKey(e.target.value)} error={add.errorOf("key")} />
      </div>
      <p className="text-[14px] text-mut">
        Lấy khóa miễn phí ở <a className="font-semibold text-primary underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>.
        Mỗi khóa từ một tài khoản Google khác nhau thì có thêm lượt dùng.
      </p>
      <Button type="submit" className="justify-self-start" disabled={add.pending || key.trim().length < 20}>{add.pending ? "Đang kiểm khóa…" : "Kiểm và thêm khóa"}</Button>
    </form>
  );
}

export function ModelPicker({ settings }: { settings: AiSettings }) {
  const [model, setModel] = useState(settings.model);
  const hasKey = settings.keys.some((k) => k.isActive && k.state !== "invalid");
  const models = useQuery({ queryKey: ["ai-models"], queryFn: () => api.get<AiModelOption[]>("/admin/ai-models"), enabled: hasKey, staleTime: 3600_000 });
  const save = useAction(() => api.put("/admin/ai-keys", { model }), { done: "Đã đổi model" });
  return (
    <form noValidate data-plain className="grid gap-2.5" onSubmit={(e) => { e.preventDefault(); save.run(); }}>
      <h3 className="font-semibold">Model</h3>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2.5">
        <Input label="Tên model Gemini" list="gemini-models" value={model} spellCheck={false} onChange={(e) => setModel(e.target.value)} error={save.errorOf("model")}
          hint={`Mặc định ${settings.defaultModel}: Google tự trỏ tới bản Flash mới nhất, nhanh và rẻ, đọc ảnh tốt.${models.isError ? " Chưa tải được danh sách model." : ""}`} />
        <Button type="submit" variant="ghost" className="mt-7" disabled={save.pending || !model.trim() || model.trim() === settings.model}>Lưu</Button>
      </div>
      <datalist id="gemini-models">
        {[{ id: settings.defaultModel, name: "Bản Flash mới nhất" }, ...(models.data ?? [])].map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </datalist>
    </form>
  );
}

/** Khóa Gemini: app dùng lần lượt từ trên xuống, khóa hết lượt thì tự nghỉ và chuyển sang khóa sau. */
export function AiKeysSection() {
  const settings = useQuery({ queryKey: ["ai-settings"], queryFn: () => api.get<AiSettings>("/admin/ai-keys") });
  return (
    <section>
      <h2>Khóa Gemini chung</h2>
      <p className="mt-1 text-[14.5px] text-mut">
        Dùng cho Nói, Chụp hóa đơn và Trợ lý AI của mọi tài khoản chưa có khóa riêng (gán ở mục Tài khoản). App dùng khóa theo thứ tự từ trên xuống.
        Khóa hết lượt thì tự nghỉ và chuyển sang khóa kế tiếp; lượt theo ngày được Google làm mới vào khoảng 14 đến 15 giờ chiều giờ Việt Nam.
        Khóa được mã hóa trước khi lưu.
      </p>
      {settings.data ? (
        <div className="mt-3 grid gap-5">
          {settings.data.keys.length ? (
            <ul className="divide-y divide-line">{settings.data.keys.map((k, i) => <KeyRow key={k.id} k={k} order={i + 1} />)}</ul>
          ) : (
            <p className="rounded-2xl bg-warn-bg px-4 py-3 text-warn">Chưa có khóa nào, nên nút Nói và Chụp hóa đơn chưa dùng được.</p>
          )}
          <AddKeyForm count={settings.data.keys.length} />
          <ModelPicker key={settings.data.model} settings={settings.data} />
        </div>
      ) : (
        <p className="mt-3 text-mut">{settings.error ? settings.error.message : "Đang tải…"}</p>
      )}
    </section>
  );
}
