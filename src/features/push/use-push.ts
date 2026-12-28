"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import { detectPlatform, type PushKind, type PushPlatform } from "@/lib/push";
import type { PushStatus } from "@/lib/types";
import { currentSubscription, disablePush, enablePush, hashEndpoint } from "./push-client";

const KEY = ["push"];
export const usePushStatus = () => useQuery({ queryKey: KEY, queryFn: () => api.get<PushStatus>("/push") });

const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : "Chưa làm được, bạn thử lại nhé");

/** Trạng thái thông báo trên máy này và các việc bật, tắt, gửi thử, chọn loại. */
export function usePush() {
  const toast = useToast();
  const queries = useQueryClient();
  const status = usePushStatus();
  const [platform, setPlatform] = useState<PushPlatform | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [hereHash, setHereHash] = useState<string | null>(null);
  const [busy, setBusy] = useState<"enable" | "disable" | "test" | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const found = detectPlatform();
      const sub = found.supported ? await currentSubscription() : null;
      const hash = sub ? await hashEndpoint(sub.endpoint) : null;
      if (!alive) return;
      setPlatform(found);
      setPermission(found.supported ? Notification.permission : null);
      setHereHash(hash);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const save = (data: PushStatus) => queries.setQueryData(KEY, data);
  const here = !!hereHash && !!status.data?.devices.some((d) => d.endpointHash === hereHash);

  const enable = async () => {
    if (!status.data) return;
    setBusy("enable");
    try {
      const result = await enablePush(status.data.publicKey);
      setPermission(Notification.permission);
      if (result === "denied") {
        toast("Bạn chưa cho phép thông báo nên app chưa gửi được", "error");
        return;
      }
      save(result);
      const sub = await currentSubscription();
      setHereHash(sub ? await hashEndpoint(sub.endpoint) : null);
      toast("Đã bật thông báo trên máy này", "success");
    } catch (e) {
      toast(messageOf(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const disable = async () => {
    setBusy("disable");
    try {
      await disablePush();
      setHereHash(null);
      await status.refetch();
      toast("Đã tắt thông báo trên máy này", "success");
    } catch (e) {
      toast(messageOf(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    setBusy("test");
    try {
      const { sent } = await api.post<{ sent: number }>("/push/test");
      toast(sent ? "Đã gửi, bạn xem thông báo trên máy nhé" : "Chưa gửi được tới máy nào. Bạn tắt rồi bật lại thông báo thử xem", sent ? "success" : "error");
      await status.refetch();
    } catch (e) {
      toast(messageOf(e), "error");
    } finally {
      setBusy(null);
    }
  };

  const setKind = async (kind: PushKind, on: boolean) => {
    if (!status.data) return;
    const off = status.data.kinds.filter((k) => (k.kind === kind ? !on : !k.on)).map((k) => k.kind);
    save({ ...status.data, kinds: status.data.kinds.map((k) => (k.kind === kind ? { ...k, on } : k)) });
    try {
      save(await api.patch<PushStatus>("/push", { off }));
    } catch (e) {
      toast(messageOf(e), "error");
      await status.refetch();
    }
  };

  const removeDevice = async (id: number) => {
    try {
      save(await api.delete<PushStatus>(`/push/devices/${id}`));
      toast("Đã bỏ máy khỏi danh sách", "success");
    } catch (e) {
      toast(messageOf(e), "error");
    }
  };

  return { status, platform, permission, here, hereHash, busy, enable, disable, test, setKind, removeDevice };
}
