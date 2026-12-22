/** Giới hạn đăng nhập sai, lưu trong bộ nhớ. Chạy nhiều máy chủ thì chuyển sang bảng hoặc Redis. */
const WINDOW_MS = 15 * 60_000;
const MAX_FAILURES = 8;
const failures = new Map<string, { count: number; resetAt: number }>();

export function isLimited(key: string, now = Date.now()) {
  const entry = failures.get(key);
  if (entry && entry.resetAt <= now) failures.delete(key);
  return (failures.get(key)?.count ?? 0) >= MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()) {
  if (failures.size > 5000) for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
  const entry = failures.get(key);
  if (entry && entry.resetAt > now) entry.count += 1;
  else failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
}

export const clearFailures = (key: string) => failures.delete(key);
