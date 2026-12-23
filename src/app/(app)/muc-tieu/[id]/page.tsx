import type { Metadata } from "next";
import { GoalDetailScreen } from "@/features/goals/goal-detail";

export const metadata: Metadata = { title: "Mục tiêu" };

export default async function Page({ params }: PageProps<"/muc-tieu/[id]">) {
  return <GoalDetailScreen id={Number((await params).id)} />;
}
