import type { ThemeKey } from "@/lib/themes";

const BARS = [[70, 38], [82, 44], [74, 34], [96, 52]];

/** Bản thu nhỏ của màn Tổng quan, tô bằng chính bảng màu đó nhờ data-theme. */
export function ThemeThumbnail({ theme }: { theme: ThemeKey }) {
  return (
    <span data-theme={theme} aria-hidden className="grid h-[116px] grid-cols-[24%_minmax(0,1fr)] overflow-hidden rounded-[11px] bg-white ring-1 ring-line sm:h-[132px]">
      <span className="grid content-start gap-1.5 border-r border-line px-[7px] py-[9px]">
        <i className="accent-bg h-3 rounded-[3px]" /><i className="h-2.5 rounded-[3px] bg-nav" /><i className="h-[5px] rounded-[3px] bg-line" /><i className="h-[5px] rounded-[3px] bg-line" />
      </span>
      <span className="grid grid-rows-[56%_minmax(0,1fr)] bg-canvas">
        <span className="hero-bg grid grid-cols-[minmax(0,1fr)_46%] gap-2 rounded-b-[10px] p-2.5">
          <span className="grid content-center gap-1.5"><i className="h-[9px] rounded-[3px] bg-hero-ink" /><i className="h-3 w-3/5 rounded bg-cta" /></span>
          <span className="grid overflow-hidden rounded-md"><i className="bg-w1" /><i className="bg-w2" /><i className="bg-w3" /><i className="bg-w4" /></span>
        </span>
        <span className="flex items-end gap-[7px] px-2.5 py-2">
          {BARS.map(([income, expense]) => (
            <span key={income} className="flex h-full flex-1 items-end gap-0.5"><i className="flex-1 rounded-t-[2px] bg-income" style={{ height: `${income}%` }} /><i className="flex-1 rounded-t-[2px] bg-expense" style={{ height: `${expense}%` }} /></span>
          ))}
        </span>
      </span>
    </span>
  );
}
