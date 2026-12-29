import { Check, ChevronDown, MessageCircle, Minus } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { Mascot } from "@/components/mascot";
import { Sticker } from "@/components/sticker";
import { ButtonLink, TextLink } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import { TIER_NAMES, TIERS } from "@/lib/plans";
import { SUPPORT_ZALO_LINK, SUPPORT_ZALO_TEXT } from "@/lib/support";
import type { PublicTier } from "@/lib/types";
import { BENEFITS, COMPARE, FAQ, FEATURES, FOR_WHO, HIGHLIGHT_TIER, HIGHLIGHTS, INSIDE, LONG_TERM, PLAN_NOTES, QUICK, REFERRAL, STEPS } from "./pricing-data";

export type Pricing = { showTiers: boolean; tiers: PublicTier[] };

/**
 * Trang Bảng giá: ai cũng mở được, không cần đăng nhập. Giá gói lấy từ các gói đang bán.
 * Admin tắt phần gói thì trang chỉ còn cách Mua dài hạn, bỏ luôn mục so hai cách.
 */
export function PricingPage({ pricing, month }: { pricing: Pricing; month: string }) {
  // Số thứ tự các mục chạy liền nhau, kể cả khi ẩn mục so hai cách.
  const order = ["benefits", "compare", "inside", "who", "plans", ...(pricing.showTiers ? ["quick"] : []), "steps", "faq", "contact"];
  const n = (key: string) => order.indexOf(key) + 1;
  return (
    <div className="pb-16">
      <header className="page-x flex items-center justify-between gap-3 pt-5">
        <Link href="/bang-gia" className="flex items-center gap-2.5 text-[17px] font-semibold">
          <span aria-hidden className="grid size-10 place-items-center rounded-2xl bg-tint"><Sticker name="ui-wallet" size={26} /></span>
          Quản Lý Chi Tiêu
        </Link>
        <TextLink href="/dang-nhap">Đăng nhập</TextLink>
      </header>
      <main className="page-x mt-4 grid grid-cols-[minmax(0,1fr)] gap-5">
        <Hero />
        <Highlights />
        <Benefits n={n("benefits")} />
        <Compare n={n("compare")} />
        <Inside n={n("inside")} />
        <ForWho n={n("who")} />
        <Plans n={n("plans")} pricing={pricing} />
        {pricing.showTiers && <Quick n={n("quick")} tiers={pricing.tiers} />}
        <Steps n={n("steps")} />
        <Faq n={n("faq")} />
        <Contact n={n("contact")} />
        <footer className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-1 text-[14px] leading-relaxed text-mut">
          <p><b className="text-ink">1 lượt AI</b> = 1 lần nói, 1 hóa đơn hoặc 1 câu hỏi Trợ lý. Lượt AI làm mới ngày 1 hằng tháng{pricing.showTiers && ", lượt ảnh làm mới mỗi ngày"}.</p>
          <p>Bảng giá tháng {month}</p>
        </footer>
      </main>
    </div>
  );
}

function ZaloButton({ variant = "primary", className }: { variant?: "primary" | "light"; className?: string }) {
  return (
    <ButtonLink href={SUPPORT_ZALO_LINK} target="_blank" rel="noopener noreferrer" variant={variant} className={className}>
      <MessageCircle aria-hidden />Nhắn Zalo {SUPPORT_ZALO_TEXT}
    </ButtonLink>
  );
}

function Hero() {
  return (
    <section className="hero-bg relative isolate overflow-hidden rounded-[30px] px-5 pt-7 pb-8 text-hero-ink sm:px-8 lg:px-12 lg:py-11">
      <div className="relative max-w-[640px]">
        <p className="text-[15px] font-semibold text-hero-mut">Bảng giá bán app</p>
        <h1 className="mt-2 text-[32px] leading-[1.15] md:text-[44px]">Sổ thu chi có AI</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-hero-mut md:text-[19px]">Nói một câu là ghi xong, chụp hóa đơn là có khoản chi, hỏi là biết tiền đi đâu.</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {[["ui-mic", "Nói để ghi"], ["ui-camera", "Chụp hóa đơn"], ["ui-handshake", "Chia tiền"], ["mascot", "Trợ lý hỏi đáp"]].map(([sticker, text]) => (
            <li key={text} className="flex items-center gap-2 rounded-full bg-white/14 py-1.5 pr-3.5 pl-1.5 text-[14.5px] font-medium ring-1 ring-white/25">
              {sticker === "mascot" ? <span className="grid size-7 place-items-center rounded-full bg-tint"><Mascot size={22} /></span> : <Sticker name={sticker} size={26} />}
              {text}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <ZaloButton variant="light" />
          <a href="#hai-cach-mua" className="inline-flex min-h-12 items-center rounded-xl bg-white/14 px-5 font-semibold ring-1 ring-white/30 transition-colors hover:bg-white/22">Xem giá</a>
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[14.5px] font-medium text-hero-mut">
          {["Dùng ngay trên trình duyệt", "Điện thoại và máy tính", "Có thông báo nhắc như app"].map((text) => (
            <li key={text} className="flex items-center gap-1.5"><Check aria-hidden className="size-[18px] shrink-0" />{text}</li>
          ))}
        </ul>
      </div>
      <Mascot wave size={190} className="absolute right-10 bottom-8 hidden drop-shadow-[0_24px_30px_#0d1f5c66] lg:block" />
    </section>
  );
}

/** Câu nói mẫu trong “ ” được tô đậm. */
function Said({ text }: { text: string }) {
  return text.split(/(“[^”]+”)/).map((part, i) => (part.startsWith("“") ? <b key={i} className="text-deep">{part}</b> : part));
}

function RowIcon({ name, size }: { name: string; size: number }) {
  return name === "mascot" ? <Mascot size={size} /> : <Sticker name={name} size={size} />;
}

function SectionTitle({ n, children, lead, className }: { n: number; children: ReactNode; lead?: string; className?: string }) {
  return (
    <div>
      <h2 className={cn("flex items-center gap-3 text-[22px] md:text-[26px]", className)}><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint text-[17px] text-deep">{n}</span>{children}</h2>
      {lead && <p className="mt-1.5 text-[15.5px] text-mut">{lead}</p>}
    </div>
  );
}

/** Dải số nổi bật dưới phần đầu trang. */
function Highlights() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {HIGHLIGHTS.map((h) => (
        <li key={h.value} className="card grid content-start gap-0.5 text-center">
          <b className="text-[26px] leading-tight text-strong tabular md:text-[30px]">{h.value}</b>
          <span className="text-[14px] leading-snug text-mut md:text-[15px]">{h.label}</span>
        </li>
      ))}
    </ul>
  );
}

function Benefits({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n} lead="Không chỉ là chỗ ghi số: app giúp bạn tiêu có kế hoạch và để dành được tiền.">Vì sao nên dùng</SectionTitle>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {BENEFITS.map((b) => (
          <li key={b.title} className="flex items-start gap-3.5 rounded-[22px] bg-soft p-4 sm:p-5">
            <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white"><Sticker name={b.sticker} size={36} /></span>
            <span className="min-w-0">
              <b className="block text-[17px]">{b.title}</b>
              <span className="mt-1 block text-[15px] leading-relaxed text-mut">{b.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Inside({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n} lead="Ghi chép, theo dõi và nhắc nhở đều nằm trong một app, không phải dùng thêm app khác.">Trong app có gì</SectionTitle>
      <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {INSIDE.map((g) => (
          <article key={g.title} className="rounded-[22px] p-4 ring-1 ring-line sm:p-5">
            <h3 className="flex items-center gap-2.5 text-[17px] font-semibold"><Sticker name={g.sticker} size={30} />{g.title}</h3>
            <ul className="mt-3 grid gap-2">{g.items.map((item) => <Perk key={item}>{item}</Perk>)}</ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function ForWho({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n}>Hợp với ai</SectionTitle>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FOR_WHO.map((p) => (
          <li key={p.who} className="grid content-start justify-items-start gap-2 rounded-[22px] bg-gradient-to-b from-tint/70 to-white p-4 ring-1 ring-line/60 sm:p-5">
            <Sticker name={p.sticker} size={44} />
            <b className="text-[17px]">{p.who}</b>
            <p className="text-[15px] leading-relaxed text-mut">{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Steps({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n} lead="Có người hỗ trợ từ lúc hỏi tới lúc dùng.">Mua thế nào</SectionTitle>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3 rounded-[22px] bg-soft p-4 sm:p-5">
            <span aria-hidden className="accent-bg grid size-10 shrink-0 place-items-center rounded-full text-[17px] font-semibold text-white">{i + 1}</span>
            <span className="min-w-0">
              <b className="block text-[16.5px]">{step.title}</b>
              <span className="mt-1 block text-[15px] leading-relaxed text-mut">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Câu hỏi thường gặp: bấm để mở, câu đầu mở sẵn. Không cần JavaScript. */
function Faq({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n}>Câu hỏi thường gặp</SectionTitle>
      <div className="mt-3 divide-y divide-line">
        {FAQ.map((item, i) => (
          <details key={item.q} open={i === 0} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-[16px] font-semibold [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown aria-hidden className="size-5 shrink-0 text-mut transition-transform group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-[15.5px] leading-relaxed text-mut">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Compare({ n }: { n: number }) {
  return (
    <section className="card">
      <SectionTitle n={n} lead="Cùng là sổ thu chi, nhưng phần việc mất thời gian nhất thì AI làm thay.">App thường và app có AI khác nhau ở đâu</SectionTitle>
      <div className="mt-5 overflow-hidden rounded-[22px] ring-1 ring-line">
        <div className="hidden grid-cols-[230px_1fr_1.2fr] text-[15px] font-semibold md:grid">
          <span />
          <span className="bg-soft px-5 py-3.5 text-mut">App sổ thu chi thường</span>
          <span className="accent-bg flex items-center gap-2 px-5 py-3.5 text-white"><span className="grid size-7 place-items-center rounded-full bg-white"><Mascot size={22} /></span>Quản Lý Chi Tiêu có AI</span>
        </div>
        {COMPARE.map((group) => (
          <Fragment key={group.title}>
            <p className="border-t border-line px-4 pt-3 pb-2 text-[13.5px] font-semibold tracking-wide text-deep uppercase first-of-type:border-t-0 md:px-5 md:first-of-type:border-t">{group.title}</p>
            {group.rows.map((row) => (
              <div key={row.task} className="grid border-t border-line md:grid-cols-[230px_1fr_1.2fr]">
                <p className="flex items-center gap-3 px-4 pt-3.5 font-semibold md:px-5 md:py-3.5"><RowIcon name={row.sticker} size={34} />{row.task}</p>
                <p className="px-4 pt-2 text-[15px] leading-relaxed text-mut md:flex md:items-center md:bg-soft md:px-5 md:py-3.5">
                  <span className="font-semibold md:hidden">App thường: </span>{row.old}
                </p>
                <p className="m-3 mt-2 rounded-2xl bg-tint px-3.5 py-2.5 text-[15px] leading-relaxed font-medium md:m-0 md:flex md:items-center md:rounded-none md:px-5 md:py-3.5">
                  <span><Said text={row.ai} /></span>
                </p>
              </div>
            ))}
          </Fragment>
        ))}
      </div>
      <p className="mt-4 flex items-start gap-2.5 rounded-2xl bg-good-bg px-4 py-3 text-[15px] leading-relaxed font-medium text-good">
        <Check aria-hidden className="mt-0.5 size-5 shrink-0" />AI chỉ làm bản nháp: bạn xem lại rồi mới lưu. AI lỗi hay đọc không ra thì không trừ lượt.
      </p>
    </section>
  );
}

function Perk({ ok = true, children }: { ok?: boolean; children: ReactNode }) {
  return (
    <li className={cn("flex items-start gap-2.5 text-[15.5px] leading-relaxed", !ok && "text-mut")}>
      {ok ? <Check aria-hidden className="mt-0.5 size-5 shrink-0 text-good" /> : <Minus aria-hidden className="mt-0.5 size-5 shrink-0 text-mut/60" />}
      <span>{children}</span>
    </li>
  );
}

function DarkPrice({ label, price }: { label: string; price: string }) {
  return (
    <p className="flex items-baseline justify-between gap-3 rounded-[20px] bg-ink px-5 py-4 text-white">
      <span className="text-[15px] font-medium text-white/75">{label}</span>
      <b className="text-[24px] tabular">{price}</b>
    </p>
  );
}

function Bar({ tone, className, children }: { tone: "good" | "goodSoft" | "main" | "mainSoft"; className?: string; children: ReactNode }) {
  const tones = { good: "bg-good text-white", goodSoft: "bg-good-bg text-good", main: "accent-bg text-white", mainSoft: "bg-tint text-deep" };
  return <span className={cn("grid min-h-11 place-items-center rounded-xl px-2 py-1 text-center text-[13px] leading-tight font-semibold sm:text-[14px]", tones[tone], className)}>{children}</span>;
}

/** Giá năm đúng bằng 12 tháng thì ghi "đủ 12 tháng"; khác thì chỉ ghi giá, không so. */
const yearNote = (t: PublicTier) => (t.month !== null && t.year === t.month * 12 ? "đủ 12 tháng" : null);

function Plans({ n, pricing }: { n: number; pricing: Pricing }) {
  const { showTiers, tiers } = pricing;
  // Mua dài hạn: từ tháng 19 lượt AI bằng nửa giá gói tháng. Đang ẩn giá gói thì không ghi giá gốc.
  const half = tiers.flatMap((t) => (t.month === null ? [] : [{ credits: `${t.credits} lượt`, was: formatMoney(t.month), now: formatMoney(Math.round(t.month / 2)) }]));
  const features = FEATURES.map((group) => ({ ...group, rows: group.rows.map(([name, has]) => [name, tiers.map((t) => has[TIERS.indexOf(t.tier)])] as const) }));
  return (
    <section id="hai-cach-mua" className="card scroll-mt-4">
      <SectionTitle n={n}>{showTiers ? "Hai cách mua" : "Cách mua"}</SectionTitle>

      <article className="mt-5 grid gap-6 rounded-[24px] bg-gradient-to-b from-tint/60 to-white p-4 ring-2 ring-primary sm:p-5 md:p-6 lg:grid-cols-2 lg:gap-8">
        <div className="grid content-start gap-4">
          <div className="flex items-start gap-3">
            <Sticker name="ui-key" size={46} />
            <div className="min-w-0 flex-1">
              <h3 className="text-[22px] leading-tight font-semibold">Mua dài hạn</h3>
              <p className="mt-0.5 text-[15px] text-mut">Trả một lần, dùng lâu dài</p>
            </div>
            <span className="accent-bg hidden shrink-0 rounded-lg px-2.5 py-1 text-[13px] font-semibold text-white sm:inline-block">Trả một lần</span>
          </div>
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-[20px] border-2 border-dashed border-track bg-white px-5 py-4">
            <span className="text-[15px] font-medium text-mut">Giá một lần</span>
            <b className="text-[30px] text-strong tabular">{LONG_TERM.price}</b>
          </p>
          <ul className="grid gap-2">{[...LONG_TERM.perks, showTiers ? LONG_TERM.half.tiers : LONG_TERM.half.alone].map((perk) => <Perk key={perk}>{perk}</Perk>)}</ul>
          <DarkPrice label="Tính năng mới, từ tháng 3" price={LONG_TERM.feature} />
        </div>
        <div className="grid content-start gap-4">
          <div className="grid grid-cols-[76px_1fr_92px] gap-x-1.5 gap-y-2 sm:grid-cols-[88px_1fr_104px]">
            <p className="col-span-3 text-[14px] font-semibold text-mut">Chỉnh sửa, thêm tính năng theo ý bạn</p>
            <Bar tone="good">Miễn phí</Bar>
            <Bar tone="goodSoft" className="col-span-2">Sau đó {LONG_TERM.feature} / tính năng</Bar>
            <p className="col-span-3 mt-1 text-[14px] font-semibold text-mut">Phí AI</p>
            <Bar tone="main" className="col-span-2">Miễn phí 1,5 năm (18 tháng)</Bar>
            <Bar tone="mainSoft">Giảm 50%</Bar>
            <span className="text-[12.5px] font-medium text-mut">Tháng 1</span>
            <span className="text-[12.5px] font-medium text-mut">Tháng 3</span>
            <span className="text-[12.5px] font-medium text-mut">Tháng 19</span>
          </div>
          {half.length > 0 && (
            <div>
              <p className="text-[14.5px] font-semibold">Lượt AI mỗi tháng từ tháng 19</p>
              <ul className={cn("mt-2.5 grid gap-2", half.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
                {half.map((item) => (
                  <li key={item.credits} className="rounded-2xl bg-white px-2 py-3 text-center ring-1 ring-line">
                    <span className="block text-[13px] font-medium text-mut">{item.credits}</span>
                    {showTiers && <s className="block text-[13px] text-mut/80">{item.was}</s>}
                    <b className="block text-[16px] text-strong tabular sm:text-[18px]">{item.now}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </article>

      {showTiers && <article className="mt-7 grid gap-5 sm:mt-5 sm:rounded-[24px] sm:p-5 sm:ring-1 sm:ring-line md:p-6">
        <div className="flex items-start gap-3">
          <Sticker name="ui-calendar" size={46} />
          <div>
            <h3 className="text-[22px] leading-tight font-semibold">Mua theo gói</h3>
            <p className="mt-0.5 text-[15px] text-mut">Dùng ngay, trả theo tháng hoặc năm. Gói nào cũng đã gồm máy chủ, lưu ảnh và AI.</p>
          </div>
        </div>
        <ul className={cn("grid gap-3", tiers.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {tiers.map((tier) => {
            const pro = tier.tier === HIGHLIGHT_TIER;
            const soft = pro ? "text-white/80" : "text-mut";
            const note = yearNote(tier);
            return (
              <li key={tier.tier} className={cn("grid content-start gap-3 rounded-[22px] p-5", pro ? "accent-bg text-white shadow-[0_16px_30px_-16px_var(--primary)]" : "bg-soft")}>
                <b className={cn("text-[22px]", !pro && "text-primary")}>{TIER_NAMES[tier.tier]}</b>
                <div>
                  {tier.month !== null ? (
                    <p><b className="text-[26px] tabular">{formatMoney(tier.month)}</b><span className={cn("text-[14px]", soft)}> / tháng</span></p>
                  ) : (
                    <p><b className="text-[26px] tabular">{formatMoney(tier.year!)}</b><span className={cn("text-[14px]", soft)}> / năm</span></p>
                  )}
                  {tier.month !== null && tier.year !== null && (
                    <p className={cn("text-[14px]", soft)}>{formatMoney(tier.year)} / năm{note && <> · <span className={cn("font-semibold", pro ? "text-white" : "text-good")}>{note}</span></>}</p>
                  )}
                </div>
                <dl className={cn("grid gap-1.5 border-t pt-3 text-[14.5px]", pro ? "border-white/25" : "border-line")}>
                  <div className="flex justify-between gap-2"><dt className={soft}>Lượt AI mỗi tháng</dt><dd className="font-semibold">{tier.credits} lượt</dd></div>
                  <div className="flex justify-between gap-2"><dt className={soft}>Lưu ảnh mỗi ngày</dt><dd className="font-semibold">{tier.photos} ảnh</dd></div>
                </dl>
              </li>
            );
          })}
        </ul>
        <div className="overflow-hidden rounded-[20px] ring-1 ring-line">
          <table className="w-full border-collapse text-left text-[15px]">
            <caption className="sr-only">Tính năng của từng gói</caption>
            <thead>
              <tr className="bg-soft">
                <th scope="col" className="px-3 py-3 text-[14px] font-semibold text-mut sm:px-4 md:px-5">Tính năng</th>
                {tiers.map((tier) => (
                  <th key={tier.tier} scope="col" className={cn("w-[46px] py-3 text-center text-[14px] font-semibold sm:w-[120px] sm:text-[15px]", tier.tier === HIGHLIGHT_TIER ? "accent-bg text-white" : "text-primary")}>{TIER_NAMES[tier.tier]}</th>
                ))}
              </tr>
            </thead>
            {features.map((group) => (
              <tbody key={group.title}>
                <tr><th colSpan={tiers.length + 1} scope="colgroup" className="border-t border-line px-3 pt-3 pb-2 sm:px-4 text-[13.5px] font-semibold tracking-wide text-deep uppercase md:px-5">{group.title}</th></tr>
                {group.rows.map(([name, has]) => (
                  <tr key={name} className="border-t border-line">
                    <th scope="row" className="px-3 py-3 text-[14.5px] font-normal leading-snug sm:px-4 sm:text-[15px] md:px-5">{name}</th>
                    {has.map((yes, i) => (
                      <td key={tiers[i].tier} className={cn("text-center", tiers[i].tier === HIGHLIGHT_TIER && "bg-tint/50")}>
                        {yes ? <Check aria-label="Có" className="mx-auto size-5 text-good" /> : <Minus aria-label="Không" className="mx-auto size-5 text-mut/50" />}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <div className="grid items-center gap-4 lg:grid-cols-[1fr_420px]">
          <ul className="grid gap-2">
            {PLAN_NOTES.yes.map((note) => <Perk key={note}>{note}</Perk>)}
            <Perk ok={false}>{PLAN_NOTES.no}</Perk>
          </ul>
          <DarkPrice label="Tính năng mới theo yêu cầu" price={PLAN_NOTES.feature} />
        </div>
      </article>}
    </section>
  );
}

function Quick({ n, tiers }: { n: number; tiers: PublicTier[] }) {
  const months = tiers.flatMap((t) => (t.month === null ? [] : [t.month]));
  const from = months.length ? `, từ ${formatMoney(Math.min(...months))}` : "";
  return (
    <section className="card">
      <SectionTitle n={n}>So nhanh hai cách</SectionTitle>
      <div className="mt-5 overflow-hidden rounded-[22px] ring-1 ring-line">
        <div className="hidden grid-cols-[240px_1fr_1fr] text-[15px] font-semibold md:grid">
          <span />
          <span className="accent-bg px-5 py-3.5 text-white">Mua dài hạn</span>
          <span className="bg-tint px-5 py-3.5 text-deep">Mua theo gói</span>
        </div>
        {QUICK.map((row) => (
          <dl key={row.label} className="grid gap-1 border-t border-line px-4 py-3.5 first-of-type:border-t-0 md:grid-cols-[240px_1fr_1fr] md:gap-0 md:p-0 md:first-of-type:border-t">
            <dt className="font-semibold text-mut md:bg-soft md:px-5 md:py-3.5">{row.label}</dt>
            <dd className={cn("text-[15px] md:px-5 md:py-3.5", row.strong && "font-semibold text-strong")}><span className="font-semibold text-ink md:hidden">Mua dài hạn: </span>{row.long}</dd>
            <dd className={cn("text-[15px] md:px-5 md:py-3.5", row.strong && "font-semibold text-strong")}><span className="font-semibold text-ink md:hidden">Mua theo gói: </span>{row.plan}{row.fromPrice && from}</dd>
          </dl>
        ))}
      </div>
    </section>
  );
}

function Contact({ n }: { n: number }) {
  return (
    <section id="lien-he" className="card scroll-mt-4">
      <div className="flex flex-col items-center gap-5 text-center md:flex-row md:text-left">
        <span aria-hidden className="grid size-24 shrink-0 place-items-center rounded-full bg-tint"><Mascot wave size={68} /></span>
        <div className="min-w-0 flex-1">
          <SectionTitle n={n} className="justify-center md:justify-start">Liên hệ mua</SectionTitle>
          <p className="mt-2 text-[16px] leading-relaxed text-mut">Nhắn Zalo để được tư vấn, chọn cách mua hợp với bạn và bắt đầu dùng ngay.</p>
          <p className="mt-1 text-[16px]">Zalo: <b className="text-[19px] text-strong tabular">{SUPPORT_ZALO_TEXT}</b></p>
        </div>
        <ZaloButton className="w-full md:w-auto" />
      </div>
      <p className="mt-5 flex items-center gap-3 rounded-2xl bg-good-bg px-4 py-3 text-[15.5px] leading-relaxed text-good">
        <Sticker name="gift" size={32} />
        <span>{REFERRAL.text} <b className="text-[17px]">{REFERRAL.rate}</b> chi phí.</span>
      </p>
    </section>
  );
}
