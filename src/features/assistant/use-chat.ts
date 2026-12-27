"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState, useSyncExternalStore } from "react";
import { api, ApiError } from "@/lib/api";
import { isOutOfCredit } from "../ai-plans/use-ai-plan";

export type ChatItem = { role: "user" | "assistant"; text: string; failed?: boolean };
type Reply = { reply: string; suggestions: string[] };

const STORE_KEY = "tro-ly-chat";
/** Máy chủ nhận tối đa 20 tin, gửi 16 tin gần nhất để còn chỗ. */
const SEND_LAST = 16;

const EMPTY: ChatItem[] = [];
let cache: ChatItem[] | null = null;
const listeners = new Set<() => void>();

/** Đọc một lần từ sessionStorage rồi giữ trong bộ nhớ. */
function read() {
  if (cache) return cache;
  try {
    cache = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "[]") as ChatItem[];
  } catch {
    cache = EMPTY;
  }
  return cache;
}
function write(items: ChatItem[]) {
  cache = items;
  sessionStorage.setItem(STORE_KEY, JSON.stringify(items));
  listeners.forEach((notify) => notify());
}
const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

/** Cuộc trò chuyện với trợ lý. Giữ trong tab này, đóng tab là hết; máy chủ không lưu. */
export function useChat() {
  // Trên máy chủ chưa có gì để đọc, nên lần vẽ đầu luôn là danh sách rỗng.
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const setItems = write;
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const queries = useQueryClient();

  const send = useCallback(async (text: string) => {
    const question = text.trim();
    if (!question || pending) return;
    // Tin báo lỗi không gửi lại cho AI.
    const history = [...items.filter((i) => !i.failed), { role: "user" as const, text: question }];
    setItems(history);
    setSuggestions([]);
    setPending(true);
    try {
      const { reply, suggestions } = await api.post<Reply>("/assistant/chat", { messages: history.slice(-SEND_LAST).map(({ role, text }) => ({ role, text })) });
      setItems([...history, { role: "assistant", text: reply }]);
      setSuggestions(suggestions);
    } catch (error) {
      setItems([...history, { role: "assistant", failed: true, text: error instanceof ApiError ? error.message : "Có lỗi xảy ra, bạn thử lại sau" }]);
      // Hết lượt AI: tải lại số lượt để màn hiện thẻ Hết lượt và khóa ô hỏi.
      if (isOutOfCredit(error)) void queries.invalidateQueries({ queryKey: ["smart-status"] });
    } finally {
      setPending(false);
    }
  }, [items, pending, setItems, queries]);

  const reset = useCallback(() => {
    setItems([]);
    setSuggestions([]);
  }, [setItems]);
  return { items, suggestions, pending, send, reset };
}
