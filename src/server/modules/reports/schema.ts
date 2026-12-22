import { z } from "zod";
import { monthSchema } from "../budgets/schema";

export const seriesQuerySchema = z.object({
  period: z.enum(["day", "week", "month", "year"]).default("month"),
  month: monthSchema.optional(),
});
