import { Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COIN_SYMBOL, usdToCoins } from "@/lib/mining";
import { rewardImages } from "@/lib/reward-images";
import { haptic } from "@/lib/telegram";

export function AccountAgeSplash({
  years,
  rewardUsd,
  coinUsd,
  onContinue,
}: {
  years: number;
  rewardUsd: number;
  coinUsd: number | null;
  onContinue: () => void;
}) {
  const ston = usdToCoins(rewardUsd, coinUsd);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Telegram Account Age Reward"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-5 backdrop-blur-xl"
    >
      <div className="stone-home-console w-full max-w-sm p-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
          <Sparkles className="h-3.5 w-3.5" /> Telegram Account Age Bonus
        </span>

        <img src={rewardImages.gift.url} alt="" className="mx-auto mt-5 h-24 w-24 object-contain" />

        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-background/70 px-3.5 py-1.5 text-xs font-semibold text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span>
            {years} {years === 1 ? "Year" : "Years"} on Telegram
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-bold">
          You earned <span className="text-symbol-gradient">${rewardUsd}.00</span>
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Your reward is based on your Telegram account age and added to your balance.
        </p>

        <div className="mt-5 rounded-2xl border border-border bg-background/75 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Credited Reward</p>
          <p className="mt-1 font-display text-4xl font-bold tracking-tight text-accent tabular-nums">
            ${rewardUsd}.00 <span className="text-base font-semibold text-muted-foreground">USD</span>
          </p>
          {ston > 0 && (
            <p className="mt-1 font-display text-sm font-semibold text-success tabular-nums">
              ≈ {ston.toLocaleString("en-US", { maximumFractionDigits: 2 })} {COIN_SYMBOL}
            </p>
          )}
        </div>

        <Button
          type="button"
          onClick={() => {
            haptic("heavy");
            onContinue();
          }}
          className="mt-5 flex h-13 w-full items-center justify-center rounded-xl bg-peach-gradient font-display text-base font-bold text-primary-foreground shadow-peach transition active:scale-[0.98]"
        >
          Claim &amp; Start Mining
        </Button>
      </div>
    </div>
  );
}