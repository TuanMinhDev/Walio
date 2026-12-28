import type { AiOrder, AiPlan } from "@/generated/prisma/client";
import type { AiOrderDto, AiPack, AiPlanDto } from "@/lib/types";

export const toOrderDto = (o: AiOrder): AiOrderDto => ({
  id: o.id,
  name: o.name,
  tier: o.tier,
  gift: o.gift,
  credits: o.credits,
  price: o.price,
  days: o.days,
  code: o.code,
  status: o.status,
  remaining: o.remaining,
  expiresAt: o.expiresAt?.toISOString() ?? null,
  note: o.note,
  createdAt: o.createdAt.toISOString(),
  sentAt: o.sentAt?.toISOString() ?? null,
  decidedAt: o.decidedAt?.toISOString() ?? null,
});

export const toPack = (o: AiOrder): AiPack => ({ id: o.id, name: o.name, gift: o.gift, credits: o.credits, remaining: o.remaining, expiresAt: o.expiresAt!.toISOString() });

export const toPlanDto = (p: AiPlan, popular = false): AiPlanDto => ({ id: p.id, name: p.name, tier: p.tier, credits: p.credits, price: p.price, days: p.days, isActive: p.isActive, popular });
