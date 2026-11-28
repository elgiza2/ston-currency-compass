import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTonAddress, useTonConnectUI } from "@tonconnect/ui-react";
import { ArrowDownUp, ArrowUpRight, Check, ChevronRight, Info, Loader2, ShieldCheck, Tv, Users, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramMark } from "@/components/gram/GramMark";
import { UserHeader } from "@/components/gram/UserHeader";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { useMining } from "@/hooks/use-mining";
import { useReferrals } from "@/hooks/use-referrals";
import { formatUsd, pricesQuery } from "@/lib/gram-price";
import {
  checkWithdrawal,
  WITHDRAWAL_ADS,
  COIN_SYMBOL,
  coinsToGram,
  WITHDRAWAL_FEE,
  WITHDRAWAL_REFERRALS,
} from "@/lib/mining";
import { shortAddress, withdrawalFeeTx } from "@/lib/payments";
import { rewardImages } from "@/lib/reward-images";
import { haptic } from "@/lib/telegram";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet — STONE Miner" },
      { name: "description", content: "Convert STON to GRAM at live prices and withdraw to your TON wallet." },
      { property: "og:title", content: "Wallet — STONE Miner" },
      { property: "og:description", content: "Convert STON to GRAM at live prices and withdraw to your TON wallet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(pricesQuery),
  component: WalletPage,
});

function WalletPage() {
  const { data: prices } = useSuspenseQuery(pricesQuery);
  const { state, convert, markFeePaid, watchAd } = useMining();
  const referrals = useReferrals();
  const [tonConnectUI] = useTonConnectUI();
  const address = useTonAddress();
  const [sheet, setSheet] = useState<"convert" | "withdraw" | null>(null);
  const [withdrawAsset, setWithdrawAsset] = useState<"STON" | "GRAM">("GRAM");
  const resumeWithdrawal = useRef(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  useEffect(() => tonConnectUI.onModalStateChange((modal) => {
    setWalletModalOpen(modal.status === "opened");
    if (modal.status === "closed" && resumeWithdrawal.current) {
      resumeWithdrawal.current = false;
      setSheet("withdraw");
    }
  }), [tonConnectUI]);
  const connectForWithdrawal = async () => {
    resumeWithdrawal.current = true;
    setWalletModalOpen(true);
    try {
      await tonConnectUI.openModal();
    } catch {
      resumeWithdrawal.current = false;
      setWalletModalOpen(false);
      setSheet("withdraw");
    }
  };

  const gramUsd = state.gram * (prices.gram ?? 0);
  const coinsUsd = state.coins * (prices.coin ?? 0);

  return (
    <AppScreen>
      <UserHeader balance={state.coins} />

      <section className="stone-home-console p-5 sm:p-6" data-enter>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">STONE Vault</p>
            <h1 className="mt-1 font-display text-3xl font-bold">Wallet</h1>
          </div>
          <img src={rewardImages.wallet.url} alt="" className="h-14 w-14 shrink-0 object-contain" />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-background/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Withdrawable GRAM</p>
            <p className="mt-1.5 font-display text-3xl font-bold tracking-tight tabular-nums">
              {state.gram.toFixed(3)} <span className="text-lg text-symbol-gradient">GRAM</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-success tabular-nums">≈ {formatUsd(gramUsd)} USD</p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Mined {COIN_SYMBOL}</p>
            <p className="mt-1.5 font-display text-3xl font-bold tracking-tight tabular-nums">
              {state.coins.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}
            </p>
            <p className="mt-1 text-xs font-semibold text-success tabular-nums">≈ {formatUsd(coinsUsd)} USD</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            onClick={() => {
              haptic("medium");
              setSheet("withdraw");
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-peach-gradient font-display text-sm font-bold text-primary-foreground shadow-peach transition active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4" /> Withdraw
          </Button>
          <Button
            type="button"
            onClick={() => {
              haptic("light");
              setSheet("convert");
            }}
            variant="outline"
            className="flex h-12 items-center justify-center gap-2 rounded-xl border-border bg-background/70 font-display text-sm font-bold"
          >
            <ArrowDownUp className="h-4 w-4 text-primary" /> Convert
          </Button>
        </div>
      </section>

      <section className="stone-surface mt-4 flex items-center gap-3.5 p-4" data-enter>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${address ? "bg-success/15 text-success ring-success/30" : "bg-primary/15 text-primary ring-primary/25"}`}>
          <Wallet className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold">{address ? "TON Wallet Connected" : "TON Wallet"}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {address ? shortAddress(address) : "Connect to pay fees or buy rigs"}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => (address ? tonConnectUI.disconnect() : tonConnectUI.openModal())}
          variant={address ? "secondary" : "default"}
          size="sm"
          className={address ? "rounded-xl text-xs font-bold" : "rounded-xl bg-peach-gradient text-xs font-bold text-primary-foreground"}
        >
          {address ? "Disconnect" : "Connect"}
        </Button>
      </section>

      <section className="stone-surface mt-4 p-4 sm:p-5" data-enter>
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <GramMark className="h-4 w-4" />
          </span>
          <p className="font-display text-sm font-bold">Live Market Rates</p>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-live" /> Live
          </span>
        </div>
        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <Tile label="GRAM" value={prices.gram != null ? formatUsd(prices.gram) : "—"} />
          <Tile label={COIN_SYMBOL} value={prices.coin != null ? formatUsd(prices.coin) : "—"} />
          <Tile
            label="RATE"
            value={
              prices.coin && prices.gram ? `${Math.round(prices.gram / prices.coin)} : 1` : "—"
            }
          />
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" />
          {prices.coin && prices.gram
            ? `${Math.round(prices.gram / prices.coin)} ${COIN_SYMBOL} ≈ 1 GRAM · prices from STON.fi`
            : "Prices from STON.fi"}
        </p>
      </section>

      <p className="mx-auto mt-5 flex max-w-xs items-center justify-center gap-2 text-center text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
        Never share your seed phrase or private key.
      </p>

      <ConvertSheet
        open={sheet === "convert"}
        onClose={() => setSheet(null)}
        coins={state.coins}
        coinUsd={prices.coin}
        gramUsd={prices.gram}
        onConvert={(amount) => convert(amount, prices.coin, prices.gram)}
      />

      <WithdrawSheet
        open={sheet === "withdraw" && !walletModalOpen}
        onClose={() => setSheet(null)}
        asset={withdrawAsset}
        amount={withdrawAsset === "GRAM" ? state.gram : state.coins}
        gramBalance={state.gram}
        stonBalance={state.coins}
        onAssetChange={setWithdrawAsset}
        feePaid={state.feePaid}
        referrals={referrals.data?.qualified ?? 0}
        adsWatched={state.adsWatched}
        onWatchAd={async () => {
          const show = (window as unknown as Record<string, (() => Promise<void>) | undefined>)["show_12137490"];
          if (!show) throw new Error("ads unavailable");
          await show();
          watchAd();
        }}
        purchasedServer={state.serverPurchases.length > 0}
        address={address}
        onConnect={connectForWithdrawal}
        onPayFee={async () => {
          await tonConnectUI.sendTransaction(withdrawalFeeTx());
          markFeePaid();
        }}
      />
    </AppScreen>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background px-2 py-3 text-center">
      <p className="truncate text-[11px] font-semibold tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-sm font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-h-[92dvh] max-w-md overflow-y-auto rounded-t-3xl border-border bg-popover px-5 pb-8">
        <div className="mt-3 flex items-center justify-between border-b border-border/70 pb-3.5">
          <DrawerTitle className="font-display text-xl font-bold">{title}</DrawerTitle>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        {children}
      </DrawerContent>
    </Drawer>
  );
}

function ConvertSheet({
  open,
  onClose,
  coins,
  coinUsd,
  gramUsd,
  onConvert,
}: {
  open: boolean;
  onClose: () => void;
  coins: number;
  coinUsd: number | null;
  gramUsd: number | null;
  onConvert: (amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  const value = Math.min(Number(amount) || 0, coins);
  const receive = coinsToGram(value, coinUsd, gramUsd);

  return (
    <Sheet open={open} onClose={onClose} title={`Convert ${COIN_SYMBOL}`}>
      <div className="mt-6 rounded-lg border border-border bg-background p-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>You pay</span>
          <Button type="button" variant="link" className="h-auto p-0 font-medium text-accent" onClick={() => setAmount(String(coins))}>
            Max {coins.toFixed(2)}
          </Button>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder="0.00"
            className="min-w-0 flex-1 bg-transparent text-3xl font-extrabold tabular-nums outline-none placeholder:text-muted-foreground"
          />
          <span className="font-bold">{COIN_SYMBOL}</span>
        </div>
      </div>
      <div className="-my-3 flex justify-center">
        <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card">
          <ArrowDownUp className="h-4 w-4" />
        </span>
      </div>
      <div className="rounded-lg border border-border bg-background p-4">
        <p className="text-sm text-muted-foreground">You receive</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="flex-1 text-3xl font-extrabold tabular-nums">{receive.toFixed(4)}</span>
          <span className="font-bold">GRAM</span>
        </div>
      </div>
      <Button
        type="button"
        disabled={value <= 0 || receive <= 0}
        onClick={() => {
          haptic("heavy");
          onConvert(value);
          setAmount("");
          onClose();
        }}
        className="mt-5 flex h-13 w-full items-center justify-center rounded-xl bg-peach-gradient font-display text-base font-bold text-primary-foreground shadow-peach transition active:scale-[0.98] disabled:opacity-50"
      >
        Convert to GRAM
      </Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Live STON.fi rate · no hidden fees</p>
    </Sheet>
  );
}

function WithdrawSheet({
  open,
  onClose,
  asset,
  amount,
  gramBalance,
  stonBalance,
  onAssetChange,
  feePaid,
  referrals,
  adsWatched,
  onWatchAd,
  purchasedServer,
  address,
  onConnect,
  onPayFee,
}: {
  open: boolean;
  onClose: () => void;
  asset: "STON" | "GRAM";
  amount: number;
  gramBalance: number;
  stonBalance: number;
  onAssetChange: (asset: "STON" | "GRAM") => void;
  feePaid: boolean;
  referrals: number;
  adsWatched: number;
  onWatchAd: () => Promise<void>;
  purchasedServer: boolean;
  address: string;
  onConnect: () => void;
  onPayFee: () => Promise<void>;
}) {
  const check = checkWithdrawal({ balance: amount, feePaid, referrals, purchasedServer, adsWatched });
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const payFee = async () => {
    setError(null);
    setPaying(true);
    try {
      await onPayFee();
      haptic("heavy");
    } catch {
      setError("Payment was cancelled. Try again when you're ready.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Withdraw">
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-border bg-background/80 p-1.5" role="group" aria-label="Withdrawal currency">
        {([
          { id: "GRAM" as const, balance: gramBalance.toFixed(3) },
          { id: "STON" as const, balance: stonBalance.toFixed(2) },
        ]).map((item) => {
          const active = item.id === asset;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => onAssetChange(item.id)}
              className={`flex flex-col items-start rounded-lg px-3 py-2 text-left transition ${
                active
                  ? "bg-primary text-primary-foreground shadow-peach"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              }`}
            >
              <span className="font-display text-xs font-bold tracking-wider">{item.id}</span>
              <span className={`font-display text-sm font-bold tabular-nums ${active ? "text-primary-foreground" : "text-foreground"}`}>
                {item.balance}
              </span>
            </button>
          );
        })}
      </div>

      {check.nextStep === "fee" && (
        <StepBody
          icon={<Wallet className="h-5 w-5" />}
          title={`Verify with ${WITHDRAWAL_FEE} GRAM`}
          text="One-time verification fee from your TON wallet."
        >
          <div className="mt-4 rounded-xl border border-border bg-background/70 p-3.5 text-left text-sm">
            <Line label="Verification fee" value={`${WITHDRAWAL_FEE} GRAM`} />
            <Line label="Wallet" value={address ? shortAddress(address) : "Not connected"} />
          </div>
          {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}
          <PrimaryButton onClick={address ? payFee : onConnect} disabled={paying}>
            {paying ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : address ? (
              <>Pay {WITHDRAWAL_FEE} GRAM</>
            ) : (
              <>Connect wallet <ChevronRight className="h-5 w-5" /></>
            )}
          </PrimaryButton>
        </StepBody>
      )}

      {check.nextStep === "ads" && (
        <StepBody icon={<Tv className="h-5 w-5" />} title={`Watch ${WITHDRAWAL_ADS} ads`} text="Complete the ad check to unlock the final step.">
          <div className="mt-4 rounded-xl border border-border bg-background/70 p-4">
            <p className="font-display text-3xl font-bold tabular-nums">
              {adsWatched} <span className="text-muted-foreground">/ {WITHDRAWAL_ADS}</span>
            </p>
            <div className="stone-progress mt-3">
              <div style={{ width: `${Math.min(100, (adsWatched / WITHDRAWAL_ADS) * 100)}%` }} />
            </div>
          </div>
          {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}
          <PrimaryButton
            disabled={paying}
            onClick={async () => {
              setError(null);
              setPaying(true);
              try { await onWatchAd(); haptic("light"); } catch { setError("Ad not available. Try again."); } finally { setPaying(false); }
            }}
          >
            {paying ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Watch ad</>}
          </PrimaryButton>
        </StepBody>
      )}

      {check.nextStep === "invites" && (
        <StepBody
          icon={<Users className="h-5 w-5" />}
          title={`Invite ${WITHDRAWAL_REFERRALS} friends or buy a server`}
          text="A friend counts only after they withdraw."
        >
          <div className="mt-4 rounded-xl border border-border bg-background/70 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Qualified Invites</p>
            <p className="mt-1 font-display text-3xl font-bold tabular-nums">
              {referrals} <span className="text-muted-foreground">/ {WITHDRAWAL_REFERRALS}</span>
            </p>
            <div className="stone-progress mt-3">
              <div style={{ width: `${Math.min(100, (referrals / WITHDRAWAL_REFERRALS) * 100)}%` }} />
            </div>
            <p className="mt-3 text-xs font-semibold text-accent">
              {WITHDRAWAL_REFERRALS - referrals} more to unlock withdrawals
            </p>
          </div>
          <Link
            to="/refer"
            onClick={onClose}
            className="mt-4 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-peach-gradient font-display text-sm font-bold text-primary-foreground shadow-peach"
          >
            Get my invite link <ChevronRight className="h-5 w-5" />
          </Link>
          <Button asChild variant="outline" className="mt-2.5 h-11 w-full rounded-xl font-display text-sm"><Link to="/servers" onClick={onClose}>Buy a server · from 1 TON <ChevronRight className="h-4 w-4" /></Link></Button>
        </StepBody>
      )}

      {check.nextStep === "balance" && (
        <StepBody
          icon={<ArrowDownUp className="h-5 w-5" />}
          title={`No ${asset} balance yet`}
          text="Mine first to build your withdrawable balance."
        >
          <Link to="/" onClick={onClose} className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-secondary font-display text-sm font-bold text-foreground">Back to mining</Link>
        </StepBody>
      )}

      {check.nextStep === "ready" && (
        <StepBody
          icon={<Check className="h-6 w-6" />}
          title="Conditions completed"
          text={`${amount.toFixed(3)} ${asset}`}
        >
          <p role="status" className="mt-4 text-sm text-muted-foreground">Withdrawal service unavailable.</p>
        </StepBody>
      )}
    </Sheet>
  );
}

function StepBody({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-4 rounded-2xl border border-border bg-card p-4 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">{icon}</span>
      <p className="mt-3 font-display text-lg font-bold">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}

function PrimaryButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-4 flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-peach-gradient font-display text-sm font-bold text-primary-foreground shadow-peach transition active:scale-[0.98] disabled:opacity-60"
    >
      {children}
    </Button>
  );
}