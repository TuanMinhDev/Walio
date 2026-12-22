import { useId } from "react";
import { MoneyBox } from "@/components/ui/field";
import { MAX_AMOUNT } from "@/lib/money";

const STEPS = [10_000, 50_000, 100_000, 500_000];

export function AmountInput({ value, onValue, error }: { value: number; onValue: (amount: number) => void; error?: string }) {
  const id = useId();
  const chip = "min-h-10 rounded-full bg-soft px-4 text-[15px] font-medium ring-1 ring-line/70 transition-colors hover:bg-tint hover:text-strong active:scale-95";
  return (
    <div>
      <label htmlFor={id} className="text-[14.5px] font-medium text-mut">Số tiền</label>
      <span className="flex items-baseline gap-1.5 border-b-2 border-ink transition-colors focus-within:border-primary">
        <MoneyBox id={id} value={value} onValue={onValue} autoFocus aria-invalid={error ? true : undefined} className="tabular h-[72px] max-w-[85%] min-w-[1ch] text-[clamp(30px,8vw,50px)] font-semibold tracking-tight outline-none [field-sizing:content] placeholder:text-field" />
        <span aria-hidden className="text-[32px] font-semibold text-mut">đ</span>
      </span>
      {error && <p role="alert" className="mt-1.5 text-sm text-danger">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {STEPS.map((step) => <button key={step} type="button" className={chip} onClick={() => onValue(Math.min(MAX_AMOUNT, value + step))}>+{step.toLocaleString("vi-VN")}</button>)}
        <button type="button" className={chip} onClick={() => onValue(0)}>Xóa số</button>
      </div>
    </div>
  );
}
