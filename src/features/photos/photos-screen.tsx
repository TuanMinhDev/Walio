"use client";
import { Camera, ImageUp } from "lucide-react";
import { Fragment, useState } from "react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { useToday } from "@/components/user-provider";
import { addMonths, monthOf } from "@/lib/dates";
import type { PhotoDto } from "@/lib/types";
import { MonthCard } from "./month-card";
import { useMomentCapture } from "./moment-sheet";
import { PhotoViewer } from "./photo-viewer";

const FIRST_MONTHS = 3;
const MORE_MONTHS = 3;

/** Ảnh theo ngày, kiểu lịch kỷ niệm: mỗi tháng một thẻ, tháng mới nhất ở trên. Bấm một ngày để xem lớn và vuốt qua lại. */
export function PhotosScreen() {
  const today = useToday();
  const [count, setCount] = useState(FIRST_MONTHS);
  const [viewing, setViewing] = useState<{ photos: PhotoDto[]; id: number } | null>(null);
  const moment = useMomentCapture();
  const months = Array.from({ length: count }, (_, i) => addMonths(monthOf(today), -i));
  return (
    <Page title="Lưu trữ" subtitle="Ảnh món và hóa đơn theo từng ngày, xem lại tiền đã đi đâu"
      actions={<>
        <Button onClick={moment.open}><Camera aria-hidden />Chụp món</Button>
        <Button variant="light" aria-label="Chọn ảnh có sẵn" className="max-sm:px-3" onClick={moment.pick}><ImageUp aria-hidden /><span className="max-sm:hidden">Chọn ảnh</span></Button>
      </>}>
      <div className="mx-auto grid w-full max-w-[520px] lg:max-w-none lg:grid-cols-2 lg:items-start lg:gap-5 xl:grid-cols-3">
        {months.map((month, i) => (
          <Fragment key={month}>
            {i > 0 && <span aria-hidden className="mx-auto -my-1 h-6 border-l-2 border-dashed border-[#b9c6e6] lg:hidden" />}
            <MonthCard month={month} today={today} onOpen={(photos, id) => setViewing({ photos, id })} onCapture={moment.choose} />
          </Fragment>
        ))}
      </div>
      <Button variant="light" className="mx-auto" onClick={() => setCount((n) => n + MORE_MONTHS)}>Xem các tháng trước</Button>
      {viewing && viewing.photos.length > 0 && <PhotoViewer photos={viewing.photos} startId={viewing.id} onClose={() => setViewing(null)} />}
      {moment.element}
    </Page>
  );
}
