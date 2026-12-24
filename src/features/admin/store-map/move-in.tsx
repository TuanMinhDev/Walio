"use client";
import { Cloud, Database, UserPlus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api";
import type { ImageMoveSummary, MoveSummary, StoreMap, StoreNode } from "@/lib/types";
import { useAction } from "@/lib/use-action";
import { Confirm, FromTo } from "../confirm-step";
import { currentNode, emptiesText, imagesText, movedText, pickRef, subOf, type MoveKind } from "../store-choices";
import { usersOf } from "./kinds";

/**
 * Trong modal một kho DB hay kho ảnh: chọn một người đang ở kho khác rồi chuyển họ vào kho này.
 * Máy chủ dùng link và khóa của người đang ở sẵn trong kho, nên không phải dán lại gì.
 */
export function MoveIn({ map, kind, node }: { map: StoreMap; kind: MoveKind; node: StoreNode }) {
  const toast = useToast();
  const [pick, setPick] = useState("");
  const [asking, setAsking] = useState(false);
  const [leaveOld, setLeaveOld] = useState(false);
  const inside = usersOf(map, kind, node.id);
  const candidates = map.accounts.filter((a) => a.userId !== null && !inside.includes(a));
  const person = candidates.find((a) => String(a.userId) === pick);
  const from = person && currentNode(map, kind, person);
  // DB riêng cũ chỉ còn mỗi người này: chuyển đi là DB đó trống, app sẽ dọn.
  const empties = kind === "db" && from && !from.shared && usersOf(map, kind, from.id).length === 1;
  const ref = pickRef(map, kind, node);
  const body = ref ? { sameAs: ref } : node.shared ? (kind === "db" ? { dbUrl: "" } : { shared: true }) : null;
  const move = useAction((payload: object) => api.put<{ moved?: MoveSummary | null; recycled?: boolean; images?: ImageMoveSummary }>(`/admin/accounts/${person!.userId}/${kind === "db" ? "database" : "images"}`, payload), {
    onDone: (r) => {
      toast(kind === "db" ? movedText(r.moved ?? null, r.recycled) : imagesText(r.images!), "success");
      setAsking(false);
      setPick("");
      setLeaveOld(false);
    },
  });
  if (!body) return null;
  const Icon = kind === "db" ? Database : Cloud;
  const where = (n: StoreNode | undefined) => (n ? `${n.name}${n.shared ? " (chung)" : ""}` : "kho khác");
  return (
    <div className="grid gap-3 border-t border-line pt-4">
      <div>
        <h3 className="flex items-center gap-2 font-semibold"><UserPlus aria-hidden className="size-5 text-primary" />Chuyển người vào kho này</h3>
        <p className="mt-1 text-[14.5px] text-mut">
          {kind === "db" ? `Chép sổ của người được chọn sang ${node.name}.` : `Chép ảnh của người được chọn sang ${node.name}.`} Danh sách chỉ có người đang ở kho khác.
        </p>
      </div>
      {candidates.length ? (
        <>
          <Select label="Người dùng" value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Chọn người</option>
            {candidates.map((a) => <option key={a.id} value={String(a.userId)}>{a.name} · đang ở {where(currentNode(map, kind, a))}</option>)}
          </Select>
          <div><Button disabled={!person || move.pending} onClick={() => setAsking(true)}>Chuyển vào {node.name}</Button></div>
        </>
      ) : (
        <p className="rounded-xl bg-soft px-3.5 py-2.5 text-[14.5px] text-mut">Mọi người đều đang ở kho này rồi.</p>
      )}
      {asking && person && (
        <Confirm title={kind === "db" ? "Chuyển sổ" : "Chuyển ảnh"} action={`Chuyển vào ${node.name}`} pending={move.pending}
          onYes={() => move.run(kind === "db" ? { ...body, leaveOld } : body)} onClose={() => setAsking(false)}>
          <FromTo icon={Icon} from={from ? [from.name, subOf(from, kind)] : ["Kho cũ", ""]} to={[node.name, subOf(node, kind)]} />
          {kind === "db" ? (
            <>
              <p>Chép sổ của <b>{person.name}</b> sang {node.name}, đếm lại cho khớp rồi mới xóa ở {where(from)}. Lỗi giữa chừng thì sổ vẫn ở chỗ cũ.</p>
              {inside.length > 0 && <p className="rounded-xl bg-tint px-3.5 py-2.5 text-[14.5px] text-strong">{node.name} đang có sổ của {inside.length} người khác. Sổ của mỗi người vẫn tách riêng, không ai thấy sổ của ai.</p>}
              {empties && !leaveOld && <p className="rounded-xl bg-warn-bg px-3.5 py-2.5 text-[14.5px] text-warn">{emptiesText(from.name)}</p>}
              <p className="text-mut">Nên làm lúc người này không ghi sổ. Ảnh không đổi chỗ.</p>
              <label className="flex items-start gap-3 rounded-xl bg-soft px-3.5 py-3">
                <input type="checkbox" checked={leaveOld} onChange={(e) => setLeaveOld(e.target.checked)} className="mt-1 size-5 accent-primary" />
                <span>Không chép dữ liệu, bắt đầu sổ mới ở chỗ mới. <span className="text-mut">Chỉ chọn khi chỗ cũ đã hỏng, dữ liệu cũ để nguyên ở đó.</span></span>
              </label>
            </>
          ) : (
            <>
              <p>Chép mọi ảnh của <b>{person.name}</b> sang {node.name}, sửa link trong sổ, rồi xóa ảnh ở {where(from)}.</p>
              <p className="text-mut">Một ảnh chép lỗi thì hủy cả lượt, ảnh vẫn ở chỗ cũ.</p>
            </>
          )}
        </Confirm>
      )}
    </div>
  );
}
