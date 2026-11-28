import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Cpu, Flame, Gift, Layers3, Users, Wallet, Zap } from "lucide-react";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramCoin } from "@/components/gram/GramCoin";
import { UserHeader } from "@/components/gram/UserHeader";
import { Button } from "@/components/ui/button";
import { useMining } from "@/hooks/use-mining";
import { formatUsd, GRAM_SWAP_URL, pricesQuery } from "@/lib/gram-price";
import { COIN_SYMBOL, dailyMiningCap, nextSessionReward, REFERRAL_USD, SESSION_MS, sessionProgress, usdToCoins, WELCOME_USD } from "@/lib/mining";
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
  const { data: prices } = useSuspenseQuery(pricesQuery);
  const { state, now, ready, start, claim, claimWelcomeGift } = useMining();
  const progress = sessionProgress(state, now);
  const mining = state.sessionStartedAt != null;
  const done = mining && progress >= 1;
  const reward = nextSessionReward(state, now);
  const liveCoins = state.coins + (mining ? reward * progress : 0);
  const usd = prices.coin != null ? liveCoins * prices.coin : null;
  const minedToday = state.minedDay === new Date(now || Date.now()).toISOString().slice(0, 10) ? state.minedToday : 0;
  const remainingMs = mining ? Math.max(0, SESSION_MS - (now - (state.sessionStartedAt ?? now))) : 0;
  const welcomeCoins = usdToCoins(WELCOME_USD, prices.coin);
  const dailyCap = dailyMiningCap(state);
  const onMainButton = () => { haptic("medium"); if (done) claim(); else if (!mining) start(); };

  return <AppScreen home>
    <UserHeader balance={state.coins} />
    <section className="grid gap-5 md:grid-cols-[1.15fr_0.85fr] md:items-start">
      <div className="stone-surface p-6 text-center md:p-8" data-enter>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[11px] font-semibold text-muted-foreground">
            <Flame className="h-3.5 w-3.5 text-accent" /> {mining ? "Mining active" : "Ready to mine"}
          </span>
          <a href={GRAM_SWAP_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3 py-1 text-[11px] font-semibold text-success transition hover:border-success/40">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-live" />
            1 {COIN_SYMBOL} = {prices.coin != null ? formatUsd(prices.coin) : "$—"}
            <ArrowUpRight className="h-3 w-3" />
          </a>
        </div>

        <div className="mx-auto my-6 w-36 sm:w-44">
          <GramCoin active={mining && !done} />
        </div>

        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Total Balance</p>
        <h1 className="mt-1.5 text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
          {liveCoins.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: mining ? 5 : 3 })}{" "}
          <span className="text-symbol-gradient">{COIN_SYMBOL}</span>
        </h1>
        <p className="mt-1 text-base font-semibold text-success tabular-nums">≈ {usd != null ? formatUsd(usd) : "$—"}</p>

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>{mining ? "Session progress" : "Mined today"}</span>
            <span className="tabular-nums">{mining ? `${Math.floor(progress * 100)}% · 2h` : `${minedToday} / ${dailyCap} ${COIN_SYMBOL}`}</span>
          </div>
          <div className="stone-progress">
            <div style={{ width: `${Math.min(100, Math.max(0, (mining ? progress : minedToday / dailyCap) * 100))}%` }} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto]">
          <Button
            onClick={onMainButton}
            disabled={mining && !done}
            className="h-13 rounded-2xl bg-peach-gradient text-base font-bold text-primary-foreground shadow-peach transition active:scale-[0.98]"
          >
            {done ? <Gift className="h-5 w-5" /> : <Zap className="h-5 w-5" />}
            {done ? `Claim ${reward} ${COIN_SYMBOL}` : mining ? `Mining · ${formatRemaining(remainingMs)}` : reward > 0 ? "Start mining" : "Daily limit reached"}
          </Button>
          <Button asChild variant="outline" className="h-13 rounded-2xl border-border bg-background/60 px-5 font-semibold">
            <Link to="/servers">Servers <ArrowUpRight className="h-4 w-4" /></Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-3 divide-x divide-border border-t border-border pt-5">
          <div>
            <p className="text-xl font-extrabold tabular-nums">{reward}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{COIN_SYMBOL} / 2h</p>
          </div>
          <div>
            <p className="text-xl font-extrabold tabular-nums">{minedToday}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Mined today</p>
          </div>
          <div>
            <p className="text-xl font-extrabold tabular-nums">{state.serverPurchases.length.toString().padStart(2, "0")}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Servers</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3.5">
        <article className="stone-surface flex items-center gap-4 p-5" data-enter>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-accent ring-1 ring-primary/25">
            <Gift className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">Welcome Gift</p>
            <h2 className="mt-0.5 text-lg font-bold">${WELCOME_USD} in {COIN_SYMBOL}</h2>
            {ready && !state.welcomeClaimed ? (
              <Button variant="link" className="mt-1 h-auto p-0 text-xs font-semibold text-accent" disabled={welcomeCoins <= 0} onClick={() => { haptic("heavy"); claimWelcomeGift(welcomeCoins); }}>
                Claim gift <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Link to="/wallet" className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
                Open wallet <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </article>

        <article className="stone-surface flex items-center gap-4 p-5" data-enter>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-accent ring-1 ring-border">
            <Layers3 className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Mining Rigs</p>
            <h2 className="mt-0.5 text-lg font-bold">Boost from 1 TON</h2>
            <Link to="/servers" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-accent">
              Explore 90 rigs <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </article>

        <div className="grid grid-cols-2 gap-3.5" data-enter>
          <Link to="/wallet" className="stone-surface flex flex-col gap-2 p-4 transition hover:border-primary/40">
            <Wallet className="h-5 w-5 text-accent" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Withdrawable</p>
            <p className="text-lg font-extrabold tabular-nums">{state.gram.toFixed(3)} <span className="text-xs font-semibold text-accent">GRAM</span></p>
          </Link>
          <Link to="/refer" className="stone-surface flex flex-col gap-2 p-4 transition hover:border-primary/40">
            <Users className="h-5 w-5 text-accent" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Referrals</p>
            <p className="text-lg font-extrabold text-accent">+${REFERRAL_USD} <span className="text-xs font-medium text-muted-foreground">/ friend</span></p>
          </Link>
        </div>

        <div className="stone-surface flex items-center justify-between px-5 py-3.5 text-xs text-muted-foreground" data-enter>
          <span className="inline-flex items-center gap-2"><Cpu className="h-4 w-4 text-accent" /> Automated 2h mining sessions</span>
          <Link to="/tasks" className="font-semibold text-accent">Earn +$3 / task</Link>
        </div>
      </div>
    </section>
  </AppScreen>;
}
function formatRemaining(ms: number) {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 3600)}:${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
