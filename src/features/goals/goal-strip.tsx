"use client";
import Link from "next/link";
import { SectionHead } from "@/components/page";
import { Sticker } from "@/components/sticker";
import { ButtonLink, TextLink } from "@/components/ui/button";
import { GoalMeter, GoalTile, PaceTag, goalMeta } from "./goal-ui";
import { useGoals } from "./use-goals";

const SHOWN = 2;

/** Khối Mục tiêu ở Tổng quan: các mục tiêu gần hạn nhất. Chưa có mục tiêu thì mời đặt một cái. */
export function GoalStrip() {
  const { data } = useGoals();
  if (!data) return null;
  const saving = data.items.filter((g) => !g.purchase).slice(0, SHOWN);
  return (
    <section>
      <SectionHead title="Mục tiêu"><TextLink href="/muc-tieu">{saving.length ? "Xem tất cả" : "Mở trang"}</TextLink></SectionHead>
      {saving.length ? (
        <ul className="mt-2 grid gap-1 md:grid-cols-2 md:gap-4">
          {saving.map((g) => (
            <li key={g.id}>
              <Link href={`/muc-tieu/${g.id}`} className="-mx-2.5 flex items-start gap-3.5 rounded-2xl p-2.5 transition-colors hover:bg-soft">
                <GoalTile icon={g.icon} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3"><b className="truncate">{g.name}</b><b className="tabular shrink-0 text-strong">{g.percent}%</b></span>
                  <span className="mt-1.5 block"><GoalMeter goal={g} /></span>
                  <span className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><small className="tabular text-[13.5px] text-mut">{goalMeta(g)}</small>{g.pace !== "onTrack" && g.pace !== "noDeadline" && <PaceTag goal={g} />}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-3.5">
          <Sticker name="piggy" size={44} />
          <p className="min-w-0 flex-1 text-mut">Để dành mua món bạn thích: app tính giúp mỗi tháng cần góp bao nhiêu.</p>
          <ButtonLink href="/muc-tieu" variant="light" size="sm">Đặt mục tiêu</ButtonLink>
        </div>
      )}
    </section>
  );
}
