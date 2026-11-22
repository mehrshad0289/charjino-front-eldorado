import Link from "next/link";
import { LOYALTY_PAGE } from "./data/loyaltyData";

/* /dashboard/loyalty — لی‌اوت کپچر ۱۴۴۰/۳۹۰ + بنر لوکال background-stroke. */

const CARD_SHADOW = "rgba(9,9,11,0.05) 0px 2px 4px 0px, rgba(9,9,11,0.02) 0px 12px 8px 0px";

function ProgressBar({ pct, heightClass }) {
  return (
    <div className={`relative w-full bg-[rgb(231,_231,_231)] rounded-[1.25rem] ${heightClass}`}>
      <div className={`bg-repeat-x overflow-hidden rounded-[1.25rem] ${heightClass}`}></div>
      <div
        className={`bg-repeat-x absolute top-0 bg-[rgb(0,_228,_201)] rounded-[1.25rem] ${heightClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function AchievementCard({ card, unlockLabel }) {
  return (
    <div
      className="grid h-full grid-cols-1 gap-4 rounded-lg bg-white pt-4 pe-6 ps-6 pb-4 min-[841px]:grid-cols-[1fr_2fr] min-[841px]:gap-[36px]"
      style={{ boxShadow: CARD_SHADOW }}
    >
      <div className="flex items-center justify-center min-[841px]:col-start-1 min-[841px]:row-span-2 min-[841px]:row-start-1">
        <div className="h-[100px] shrink-0 overflow-hidden">
          <img
            alt=""
            src={card.image}
            className="block size-full object-contain align-middle"
          />
        </div>
      </div>
      <div className="min-[841px]:col-start-2 min-[841px]:row-start-1">
        <div>{card.title}</div>
        <div className="text-[rgb(106,_102,_123)]">{card.description}</div>
      </div>
      <div className="flex flex-col justify-end gap-[8px] min-[841px]:col-start-2 min-[841px]:row-start-2">
        <div className="flex items-end justify-between">
          <div className="flex items-center gap-[4px]">
            <span className="block whitespace-nowrap font-bold">{card.progress}</span>
            <span className="block text-[rgb(106,_102,_123)]">{unlockLabel}</span>
          </div>
          <div className="flex flex-col items-end gap-[2px]">
            <div>
              <div className="h-9 w-8 overflow-hidden align-middle fill-[rgb(231,_231,_231)]">
                <img src={card.coin} className="block size-full" alt="" />
              </div>
            </div>
            <span className="block text-[rgb(106,_102,_123)]">{card.reward}</span>
          </div>
        </div>
        <div>
          <ProgressBar pct={0} heightClass="h-[14px]" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardLoyalty() {
  const { streak, points, achievements, dedication } = LOYALTY_PAGE;
  return (
    <div className="relative mt-[16px] grid w-full max-w-[1048px] gap-[56px] px-6 pb-[50px] pt-0">
      <div style={{ gridArea: "1 / 1 / 2 / 2" }}>
        <div className="relative">
          <div className="relative min-h-[230px] overflow-hidden rounded-lg bg-[rgb(252,_231,_182)]">
            <img
              alt=""
              src={streak.headerBg}
              srcSet={`${streak.headerBg} 1x, ${streak.headerBg2x} 2x`}
              width={streak.headerBgWidth}
              height={streak.headerBgHeight}
              fetchPriority="high"
              decoding="sync"
              className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[230px] w-full object-cover"
            />
            <div className="relative z-[1] flex min-h-[230px] flex-col items-center pt-0 pe-4 ps-4 pb-4">
              <div className="mt-14 text-[20px] font-bold leading-[30px] min-[601px]:mt-4">{streak.title}</div>
              <div className="mt-[12px] flex gap-[10px]">
                {streak.items.map((item, i) => (
                  <div key={i} className="flex flex-col items-center gap-[4px]">
                    <div className="h-12 shrink-0 overflow-hidden opacity-[0.35]">
                      <img
                        alt=""
                        src={item.image}
                        className="block aspect-[auto_42_/_48] h-12 w-[42px] object-contain align-middle"
                      />
                    </div>
                    {item.label && (
                      <p className="text-[14px] leading-[21px] text-[rgb(67,_66,_82)]">{item.label}</p>
                    )}
                  </div>
                ))}
              </div>
              <span className="mb-[12px] mt-[12px] block text-center">{streak.caption}</span>
              <div className="w-full max-w-[572px]">
                <div className="mb-[10px] text-start text-[14px] leading-[19.6px]">{streak.rankRow.line}</div>
                <div className="mt-[6px]">
                  <ProgressBar pct={streak.progressPct} heightClass="h-2" />
                </div>
              </div>
            </div>
          </div>
          <Link
            href={streak.howItWorksHref}
            className="absolute start-0 top-0 z-[2] max-w-[46%] px-3.5 py-3 text-[14px] leading-[21px] underline min-[601px]:max-w-none min-[601px]:px-6 min-[601px]:py-4"
          >
            {streak.howItWorks}
          </Link>
        </div>
        <div className="inline">
          <div className="rounded-lg bg-white">
            <div className="relative z-[2] rounded-lg bg-white pt-4 pe-6 ps-6 pb-4">
              <p className="text-[14px] leading-[21px]">{points.heading}</p>
              <div className="mt-[8px] flex items-center gap-[8px]">
                <div className="h-[33px] shrink-0 overflow-hidden">
                  <img
                    alt={points.coinAlt}
                    src={points.coin}
                    className="block aspect-[auto_34_/_33] h-[33px] w-[34px] object-contain align-middle"
                  />
                </div>
                <p className="text-[32px] font-bold leading-[38.4px]">{points.amount}</p>
              </div>
              <p className="mt-[2px] text-[14px] leading-[21px] text-[rgb(106,_102,_123)]">{points.hint}</p>
            </div>
            <hr className="h-px overflow-hidden border-t-[0.8px]" style={{ borderTopColor: "rgb(231, 231, 231)" }} />
            <div className="flex items-center justify-between pt-4 pe-6 ps-6 pb-6">
              <div className="flex flex-col items-start gap-1 min-[481px]:flex-row min-[481px]:items-center min-[481px]:gap-[42px]">
                <p className="text-[14px] font-bold leading-[21px]">{points.tierCost}</p>
                <p className="text-[14px] leading-[21px] text-[rgb(106,_102,_123)]">{points.tierValue}</p>
              </div>
              <div>
                <button
                  type="button"
                  aria-label={points.redeemLabel}
                  disabled
                  className="inline-block min-h-[42px] w-full min-w-[70px] overflow-hidden rounded-lg bg-[rgb(244,_244,_244)] px-4 pb-[10px] pt-[10px] text-center text-[14px] font-bold leading-[21px] text-[rgb(20,_20,_26)]"
                >
                  <span className="flex items-center justify-center gap-[6px] text-center opacity-[0.2]">
                    <span className="block text-center">{points.redeemLabel}</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ gridArea: "2 / 1 / 3 / 2" }}>
        <div className="inline">
          <div className="mb-[18px] flex flex-col gap-[4px]">
            <p className="text-[18px] leading-[21px]">{achievements.heading}</p>
            <div className="text-[rgb(106,_102,_123)]">{achievements.counter}</div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 min-[841px]:grid-cols-2">
          {achievements.cards.map((card) => (
            <AchievementCard key={card.title} card={card} unlockLabel={achievements.unlockLabel} />
          ))}
        </div>
      </div>

      <div style={{ gridArea: "3 / 1 / 4 / 2" }}>
        <div className="inline">
          <div className="mb-[18px] flex flex-col gap-[4px]">
            <p className="text-[18px] leading-[21px]">{dedication.heading}</p>
            <div className="text-[rgb(106,_102,_123)]">{dedication.description}</div>
          </div>
        </div>
        <div
          className="flex flex-col items-center gap-[16px] rounded-lg bg-white pt-[42px] pe-[10px] ps-[10px] pb-[42px]"
          style={{
            boxShadow: CARD_SHADOW,
            backgroundImage: `url("${dedication.backgroundImage}")`,
            backgroundRepeat: "no-repeat",
            backgroundPosition: "center",
            backgroundSize: "cover",
          }}
        >
          <p className="text-[14px] leading-[21px]">{dedication.text}</p>
          <div>
            <Link
              href={dedication.buttonHref}
              aria-label={dedication.buttonLabel}
              className="inline-block min-h-[42px] w-full min-w-[70px] overflow-hidden rounded-lg bg-[rgb(34,_33,_39)] px-4 pb-[10px] pt-[10px] text-center text-[14px] font-bold leading-[21px] text-white"
            >
              <span className="flex items-center justify-center gap-[6px] text-center">
                <span className="block text-center">{dedication.buttonLabel}</span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
