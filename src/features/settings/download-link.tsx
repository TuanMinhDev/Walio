import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui/button";

type Props = { format: "csv" | "json" } & Pick<ComponentProps<typeof ButtonLink>, "variant" | "size" | "children">;

/** Tải tệp trực tiếp từ API, không qua điều hướng của Next. */
export function DownloadLink({ format, ...props }: Props) {
  return <ButtonLink href={`/api/export?format=${format}`} prefetch={false} download {...props} />;
}
