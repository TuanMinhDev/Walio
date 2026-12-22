/** Ghép class, bỏ giá trị rỗng. */
export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
