import { cn } from "@/lib/cn";

type Props<T extends string> = { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void; className?: string };

export function Segmented<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-0.5 rounded-[14px] bg-soft p-1 ring-1 ring-line/60", className)}>
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
          className="min-h-10 flex-1 rounded-[9px] px-2 text-[14.5px] font-medium whitespace-nowrap text-mut transition-colors hover:text-ink aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-strong aria-pressed:shadow-[0_2px_8px_-2px_#0f172a2e] sm:px-4 sm:text-[15px]"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
