/** Danh mục chính và danh mục phụ (một tầng). Dùng chung cho máy chủ và giao diện. */
type Node = { id: number; parentId: number | null };

/** Id danh mục chính của từng danh mục: danh mục chính trỏ về chính nó, danh mục phụ trỏ về danh mục cha. */
export function mainIds(categories: Node[]) {
  const ids = new Set(categories.map((c) => c.id));
  return new Map(categories.map((c) => [c.id, c.parentId !== null && ids.has(c.parentId) ? c.parentId : c.id]));
}

/** Danh mục chính theo thứ tự cũ, mỗi cái kèm danh mục phụ của nó. Danh mục phụ mất cha thì đứng như danh mục chính. */
export function categoryTree<T extends Node>(categories: T[]): (T & { children: T[] })[] {
  const main = mainIds(categories);
  const children = new Map<number, T[]>();
  for (const c of categories) if (main.get(c.id) !== c.id) children.set(main.get(c.id)!, [...(children.get(main.get(c.id)!) ?? []), c]);
  return categories.filter((c) => main.get(c.id) === c.id).map((c) => ({ ...c, children: children.get(c.id) ?? [] }));
}

/** "Ăn uống · Trà sữa" cho danh mục phụ, tên thường cho danh mục chính. */
export const categoryLabel = (c: { name: string; parent?: { name: string } | null }) => (c.parent ? `${c.parent.name} · ${c.name}` : c.name);
