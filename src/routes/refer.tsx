import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Copy, Gift, Share, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramMark } from "@/components/gram/GramMark";
import { UserHeader } from "@/components/gram/UserHeader";
import { useMining } from "@/hooks/use-mining";
import { useReferrals } from "@/hooks/use-referrals";
import { BOT_URL, inviteLink } from "@/lib/bot";
import { pricesQuery } from "@/lib/gram-price";
import { COIN_SYMBOL, REFERRAL_USD, usdToCoins, WELCOME_USD } from "@/lib/mining";
import { rewardImages } from "@/lib/reward-images";
import { haptic, openTelegramLink } from "@/lib/telegram";

export const Route = createFileRoute("/refer")({
  head: () => ({
    meta: [
      { title: "Invite friends — STONE Miner" },
      { name: "description", content: "Share your STONE Miner invite link and view referral rewards." },
      { property: "og:title", content: "Invite friends — STONE Miner" },
      { property: "og:description", content: "Share your STONE Miner invite link and view referral rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(pricesQuery),
  component: ReferPage,
});

function ReferPage() {
  const { data: prices } = useSuspenseQuery(pricesQuery);
  const perFriend = usdToCoins(REFERRAL_USD, prices.coin);
  const { state } = useMining();
  const referrals = useReferrals();
  const link = referrals.data ? inviteLink(referrals.data.userId) : null;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!link) return;
    haptic("light");
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const share = () => {
    if (!link) return;
    haptic("medium");
    const text = `Mine ${COIN_SYMBOL} with me and cash out in GRAM. You get a free $${WELCOME_USD} welcome gift.`;
    openTelegramLink(
      `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`,
    );
  };

  const earned = referrals.data?.earnedCoins ?? 0;

  return (
    <AppScreen>
      <UserHeader balance={state.coins} />

      <section className="mb-6" data-enter>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Referral Program</p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Invite friends</h1>
      </section>

      <section className="stone-surface game-banner flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6" data-enter>
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-accent ring-1 ring-primary/25">
            <img src={rewardImages.gift.url} alt="" className="h-20 w-20 object-contain" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">For every qualified friend</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums sm:text-4xl">
              +{perFriend.toFixed(1)} <span className="text-symbol-gradient text-xl">{COIN_SYMBOL}</span>
            </p>
          </div>
        </div>
        <span className="rounded-full bg-success/15 px-3.5 py-1.5 text-xs font-bold text-success">
          ≈ ${REFERRAL_USD} per referral
        </span>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-3" data-enter>
        <Stat icon={<Users className="h-5 w-5" />} value={referrals.data?.qualified ?? 0} label="QUALIFIED" highlight />
        <Stat icon={<Clock className="h-5 w-5" />} value={referrals.data?.pending ?? 0} label="PENDING" />
        <Stat icon={<GramMark className="h-5 w-5" />} value={Number(earned.toFixed(1))} label="EARNED" />
      </section>

      <section className="stone-surface mt-4 p-5" data-enter>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your invite link</p>
        <div className="mt-3 truncate rounded-xl border border-border bg-background/70 px-4 py-3.5 font-mono text-xs sm:text-sm">
          {link ?? (referrals.inTelegram ? "Loading your invite link…" : "Open in Telegram")}
        </div>
        <div className="mt-3 grid grid-cols-[2fr_3fr] gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={copy}
            disabled={!link}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border-border bg-background/70 font-bold transition active:scale-95"
          >
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          <Button
            type="button"
            onClick={share}
            disabled={!link}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-peach-gradient font-bold text-primary-foreground shadow-peach transition active:scale-95"
          >
            <Share className="h-4 w-4" /> Share invite
          </Button>
        </div>
      </section>

      {!referrals.inTelegram && <Button variant="outline" className="mt-4 h-12 w-full rounded-xl" onClick={() => openTelegramLink(BOT_URL)}>Open Telegram bot <ChevronRightIcon /></Button>}
      {referrals.error && <div role="alert" className="mt-4 text-sm text-destructive">{referrals.error.message}<Button variant="ghost" onClick={() => void referrals.refetch()}>Retry</Button></div>}
      {(referrals.data?.awaitingPriceUsd ?? 0) > 0 && <p className="mt-4 text-sm text-muted-foreground">${referrals.data?.awaitingPriceUsd} awaiting {COIN_SYMBOL} market price.</p>}
      {referrals.data && referrals.data.friends.length > 0 && <section className="stone-surface mt-4 p-5">
        <h2 className="text-base font-bold">Recent friends · {referrals.data.total}</h2>
        <ul className="mt-3 divide-y divide-border">{referrals.data.friends.map((friend, index) => <li key={`${friend.joinedAt}-${index}`} className="flex items-center justify-between gap-3 py-3 text-sm">
          <span className="min-w-0 break-words">{friend.name || "Telegram friend"}</span>
          <span className={`flex shrink-0 items-center gap-1 ${friend.qualified ? "text-success" : "text-muted-foreground"}`}>{friend.qualified ? <Check className="h-4 w-4" /> : <Clock className="h-4 w-4" />}{friend.qualified ? "Qualified" : "Pending withdrawal"}</span>
        </li>)}</ul>
      </section>}

      <section className="stone-surface mt-4 p-5" data-enter>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">How it works</p>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            "Share your link.",
            "Your friend joins and withdraws.",
            `Earn $${REFERRAL_USD} in ${COIN_SYMBOL}.`,
          ].map((step, i) => (
            <li key={step} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-accent">
                {i + 1}
              </span>
              <span className="pt-0.5 text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </AppScreen>
  );
}

function ChevronRightIcon() { return <Share className="h-4 w-4" />; }

function Stat({
  icon,
  value,
  label,
  highlight = false,
}: {
  icon: ReactNode;
  value: number;
  label: string;
  highlight?: boolean;
}) {
  return (
    <div className="stone-surface flex flex-col items-center px-2 py-4 text-center">
      <span
        className={
          highlight
            ? "flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent"
            : "flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"
        }
      >
        {icon}
      </span>
      <span className="mt-2.5 text-2xl font-extrabold tabular-nums">{value}</span>
      <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground">{label}</span>
    </div>
  );
}