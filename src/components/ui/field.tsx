"use client";
import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatNumber, parseAmount } from "@/lib/money";

const BOX = "h-12 w-full min-w-0 rounded-xl border-[1.5px] bg-white px-3.5 text-base text-ink transition-[border-color,box-shadow] placeholder:text-[#7d8c8f] focus:border-primary focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--primary)_14%,transparent)]";
const border = (error?: string) => (error ? "border-danger" : "border-field");

type FieldProps = { label: string; error?: string; hint?: string };
type Control = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/** Nhãn, ô nhập, gợi ý và lỗi. Lỗi được đọc kèm ô nhập với trình đọc màn hình. */
export function Field({ label, error, hint, children }: FieldProps & { children: (control: Control) => ReactNode }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[14.5px] font-medium text-mut">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("mt-1.5 text-sm", error ? "text-danger" : "text-mut")}>{note}</p>}
    </div>
  );
}

export function Input({ label, error, hint, className, ...props }: FieldProps & ComponentProps<"input">) {
  return (
    <Field {...{ label, error, hint }}>
      {(control) => <input {...control} className={cn(BOX, border(error), className)} {...props} />}
    </Field>
  );
}

export function Select({ label, error, hint, children, ...props }: FieldProps & ComponentProps<"select">) {
  return (
    <Field {...{ label, error, hint }}>
      {(control) => (
        <span className="relative block">
          <select {...control} className={cn(BOX, border(error), "appearance-none pr-10")} {...props}>{children}</select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-3.5 right-3 size-5 text-mut" />
        </span>
      )}
    </Field>
  );
}

type MoneyProps = Omit<ComponentProps<"input">, "value" | "onChange"> & { value: number; onValue: (amount: number) => void };

/** Ô nhập tiền: tự chấm hàng nghìn và giữ con trỏ đúng chỗ khi sửa giữa số. */
export function MoneyBox({ value, onValue, ...props }: MoneyProps) {
  return (
    <input
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      {...props}
      value={value ? formatNumber(value) : ""}
      onChange={(event) => {
        const box = event.currentTarget;
        const digitsAfter = box.value.slice(box.selectionStart ?? box.value.length).replace(/\D/g, "").length;
        const amount = parseAmount(box.value);
        const text = amount ? formatNumber(amount) : "";
        let caret = text.length;
        for (let left = digitsAfter; left > 0 && caret > 0; caret--) if (/\d/.test(text[caret - 1])) left--;
        box.value = text;
        box.setSelectionRange(caret, caret);
        onValue(amount);
      }}
    />
  );
}

export function MoneyInput({ label, error, hint, ...props }: FieldProps & MoneyProps) {
  return (
    <Field {...{ label, error, hint }}>
      {(control) => (
        <span className="relative block">
          <MoneyBox {...control} className={cn(BOX, border(error), "tabular pr-8")} {...props} />
          <span aria-hidden className="absolute top-3 right-3.5 text-mut">đ</span>
        </span>
      )}
    </Field>
  );
}
