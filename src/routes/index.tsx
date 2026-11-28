import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Cpu, Gift, Layers3, Sparkles, Users, Wallet, Zap } from "lucide-react";
import { AccountAgeSplash } from "@/components/gram/AccountAgeSplash";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramCoin } from "@/components/gram/GramCoin";
import { UserHeader } from "@/components/gram/UserHeader";
import { Button } from "@/components/ui/button";
import { useMining } from "@/hooks/use-mining";
import { formatUsd, GRAM_SWAP_URL, pricesQuery, usePrices } from "@/lib/gram-price";
import { accountAgeRewardUsd, COIN_SYMBOL, dailyMiningCap, DEFAULT_ACCOUNT_YEARS, nextSessionReward, REFERRAL_USD, SESSION_MS, sessionProgress, TASK_USD } from "@/lib/mining";
import { rewardImages } from "@/lib/reward-images";
import { haptic } from "@/lib/telegram";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "STONE — Your mining overview" },
    { name: "description", content: "Your STONE mining overview. Collect your welcome gift, mine STON, explore servers and manage your TON wallet." },
    { property: "og:title", content: "STONE — Your mining overview" },
    { property: "og:description", content: "Mine STON, collect rewards and manage your wallet at live market prices." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(pricesQuery),
  component: HomePage,
});

function HomePage() {
  const prices = usePrices(Route.useLoaderData());
  const { state, now, ready, start, claim, dismissWelcomeIntro } = useMining();
  const progress = sessionProgress(state, now);
  const mining = state.sessionStartedAt != null;
  const done = mining && progress >= 1;
  const reward = nextSessionReward(state, now);
  const liveCoins = state.coins + (mining ? reward * progress : 0);
  const usd = prices.coin != null ? liveCoins * prices.coin : null;
  const minedToday = now > 0 && state.minedDay === new Date(now).toISOString().slice(0, 10) ? state.minedToday : state.minedToday;
  const remainingMs = mining ? Math.max(0, SESSION_MS - (now - (state.sessionStartedAt ?? now))) : 0;
  const dailyCap = dailyMiningCap(state);
  const ringRatio = Math.min(1, Math.max(0, mining ? progress : minedToday / dailyCap));
  const ringCircumference = 2 * Math.PI * 84;
  const accountYears = state.accountYears ?? DEFAULT_ACCOUNT_YEARS;
  const welcomeUsd = state.welcomeUsd ?? accountAgeRewardUsd(accountYears);
  const onMainButton = () => { haptic("medium"); if (done) claim(); else if (!mining) start(); };

  return <AppScreen home>
    {ready && !state.welcomeIntroSeen && (
      <AccountAgeSplash
        years={accountYears}
        rewardUsd={welcomeUsd}
        coinUsd={prices.coin}
        onContinue={dismissWelcomeIntro}
      />
    )}
    <UserHeader balance={state.coins} />
    <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
      <div className="stone-home-console p-5 sm:p-7" data-enter>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-3 py-1 text-[11px] font-semibold text-foreground">
            <span className={`h-2 w-2 rounded-full ${mining ? "bg-primary animate-live" : "bg-muted-foreground"}`} />
            {done ? "Session complete" : mining ? `Active · ${formatRemaining(remainingMs)}` : "Console ready"}
          </span>
          <a href={GRAM_SWAP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-[11px] font-semibold text-success transition hover:border-success/40">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-live" />
            1 {COIN_SYMBOL} = {prices.coin != null ? formatUsd(prices.coin) : "$—"}
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <div className="mt-6 flex flex-col items-center text-center">
          <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
            <svg viewBox="0 0 184 184" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="92" cy="92" r="84" fill="none" stroke="currentColor" strokeWidth="6" className="text-secondary" />
              <circle
                cx="92"
                cy="92"
                r="84"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringCircumference * (1 - ringRatio)}
                className="text-primary transition-[stroke-dashoffset] duration-700"
              />
            </svg>
            <div className="w-32 sm:w-36">
              <GramCoin active={mining && !done} />
            </div>
          </div>

          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Total Balance</p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
            {liveCoins.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: mining ? 5 : 3 })}{" "}
            <span className="text-symbol-gradient">{COIN_SYMBOL}</span>
          </h1>
          <p className="mt-1 font-display text-sm font-semibold text-success tabular-nums">
            ≈ {usd != null ? formatUsd(usd) : "$—"} USD
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto]">
          <Button
            onClick={onMainButton}
            disabled={mining && !done}
            className="h-13 rounded-xl bg-peach-gradient font-display text-base font-bold text-primary-foreground shadow-peach transition active:scale-[0.98]"
          >
            {done ? <Gift className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
            {done ? `Claim ${reward} ${COIN_SYMBOL}` : mining ? `Mining · ${formatRemaining(remainingMs)}` : reward > 0 ? "Start mining" : "Daily limit reached"}
          </Button>
          <Button asChild variant="outline" className="h-13 rounded-xl border-border bg-background/70 px-5 font-display font-semibold">
            <Link to="/servers"><Cpu className="h-4 w-4 text-primary" /> Boost Rigs</Link>
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-border bg-background/60 p-3 text-center">
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-foreground">{reward}</p>
            <p className="text-[11px] text-muted-foreground">{COIN_SYMBOL} / 2h</p>
          </div>
          <div className="border-x border-border">
            <p className="font-display text-lg font-bold tabular-nums text-foreground">{minedToday}<span className="text-xs font-normal text-muted-foreground">/{dailyCap}</span></p>
            <p className="text-[11px] text-muted-foreground">Today</p>
          </div>
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-primary">{state.serverPurchases.length.toString().padStart(2, "0")}</p>
            <p className="text-[11px] text-muted-foreground">Rigs</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <article className="stone-surface game-banner flex items-center gap-4 p-4 sm:p-5" data-enter>
          <img src={rewardImages.gift.url} alt="" className="h-14 w-14 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Sparkles className="h-3 w-3" /> {accountYears}y Telegram Bonus
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold">${welcomeUsd} in {COIN_SYMBOL}</h2>
            {!state.welcomeClaimed ? (
              <p className="mt-0.5 text-xs text-muted-foreground">Crediting at live price…</p>
            ) : (
              <Link to="/wallet" className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline">
                View in wallet <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </article>

        <div className="grid grid-cols-2 gap-3" data-enter>
          <Link to="/wallet" className="stone-surface flex flex-col justify-between gap-3 p-4 transition hover:border-primary/45">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Wallet className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Withdrawable</p>
              <p className="mt-0.5 font-display text-lg font-bold tabular-nums">{state.gram.toFixed(3)} <span className="text-xs font-semibold text-primary">GRAM</span></p>
            </div>
          </Link>
          <Link to="/refer" className="stone-surface flex flex-col justify-between gap-3 p-4 transition hover:border-primary/45">
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                <Users className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Invite Bonus</p>
              <p className="mt-0.5 font-display text-lg font-bold text-accent">+${REFERRAL_USD} <span className="text-xs font-normal text-muted-foreground">/ friend</span></p>
            </div>
          </Link>
        </div>

        <div className="stone-surface divide-y divide-border overflow-hidden" data-enter>
          <Link to="/tasks" className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-secondary/50">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success/15 text-success">
                <Layers3 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold">Partner Tasks</p>
                <p className="text-xs text-muted-foreground">Earn +${TASK_USD} in {COIN_SYMBOL} each</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </Link>
          <Link to="/servers" className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-secondary/50">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <Cpu className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold">Mining Servers</p>
                <p className="text-xs text-muted-foreground">90 rigs · from 1 TON</p>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </Link>
        </div>
      </div>
    </section>
  </AppScreen>;
}
function formatRemaining(ms: number) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 3600)}:${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
