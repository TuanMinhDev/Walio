/** Chỗ đặt thẻ lời của lớp hướng dẫn. Mọi tọa độ tính trong khung màn đang thấy (như getBoundingClientRect). */
export type Box = { left: number; top: number; width: number; height: number };
export type Size = { width: number; height: number };
/** below, above: thẻ nằm dưới hoặc trên chỗ được chỉ. right: thẻ nằm bên phải, dùng cho menu dọc của máy tính. */
export type Side = "below" | "above" | "right";
/** tail: vị trí mũi nhọn của thẻ, tính từ mép trái thẻ (below, above) hoặc mép trên thẻ (right). */
export type TipPlace = { side: Side; left: number; top: number; tail: number };

/** Khoảng từ mép chỗ được chỉ tới thẻ lời. */
export const TIP_GAP = 20;
/** Chiều cao đoán trước của thẻ lời, dùng khi chưa đo được. */
export const TIP_HEIGHT = 220;
const EDGE = 16;
/** Robot ngồi trên mép trên của thẻ, nên thẻ không lên sát đầu màn. */
const ROBOT_ROOM = 56;
const TAIL_MIN = 24;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** Thanh dọc cao và hẹp, bên phải còn chỗ: menu trái của máy tính. */
const isSidePanel = (box: Box, view: Size, card: Size) =>
  box.height > view.height * 0.5 && box.width < view.width / 3 && view.width - (box.left + box.width) >= card.width + TIP_GAP + EDGE;

/**
 * Đặt thẻ lời cạnh chỗ được chỉ. Dưới còn đủ chỗ thì nằm dưới, không thì nằm trên.
 * Cả hai bên đều chật thì chọn bên rộng hơn và giữ thẻ trong màn, chấp nhận đè lên một phần chỗ được chỉ.
 */
export function placeTip(box: Box, view: Size, card: Size): TipPlace {
  const right = box.left + box.width;
  const bottom = box.top + box.height;
  if (isSidePanel(box, view, card)) {
    const top = clamp(box.top + box.height / 2 - card.height / 2, ROBOT_ROOM, view.height - card.height - EDGE);
    return { side: "right", left: right + TIP_GAP, top, tail: clamp(box.top + box.height / 2 - top, TAIL_MIN, card.height - TAIL_MIN) };
  }
  const below = view.height - bottom - TIP_GAP - EDGE;
  const above = box.top - TIP_GAP - ROBOT_ROOM;
  const side: Side = below >= card.height ? "below" : above >= card.height ? "above" : below >= above ? "below" : "above";
  const center = box.left + box.width / 2;
  const left = clamp(center - card.width / 2, EDGE, view.width - EDGE - card.width);
  const top = side === "below" ? Math.min(bottom + TIP_GAP, view.height - card.height - EDGE) : Math.max(ROBOT_ROOM, box.top - TIP_GAP - card.height);
  return { side, left, top, tail: clamp(center - left, TAIL_MIN, card.width - TAIL_MIN) };
}

/**
 * Cần cuộn trang thêm bao nhiêu (dương là cuộn xuống) để chỗ được chỉ và thẻ lời cùng nằm gọn trong màn. 0 là khỏi cuộn.
 * Chỗ quá cao thì đưa mép trên của nó lên gần đầu màn.
 */
export function scrollFor(box: Box, view: Size, card: Size): number {
  const bottom = box.top + box.height;
  if (isSidePanel(box, view, card)) return 0;
  const inView = box.top >= 8 && bottom <= view.height - 8;
  const roomBelow = view.height - bottom - TIP_GAP - EDGE;
  const roomAbove = box.top - TIP_GAP - ROBOT_ROOM;
  if (inView && (roomBelow >= card.height || roomAbove >= card.height)) return 0;
  const need = box.height + TIP_GAP + card.height;
  const top = need <= view.height - EDGE * 2 ? Math.max(EDGE + 8, (view.height - need) / 2) : EDGE + 8;
  return Math.round(box.top - top);
}
