import { createFileRoute } from "@tanstack/react-router";
import { useTonAddress, useTonConnectUI } from "@tonconnect/ui-react";
import { Check, ChevronLeft, ChevronRight, Cpu, Loader2, Wallet, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { AppScreen } from "@/components/gram/AppScreen";
import { UserHeader } from "@/components/gram/UserHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useMining } from "@/hooks/use-mining";
import { COIN_SYMBOL, SERVERS, serverSessionReward } from "@/lib/mining";
import { serverImages } from "@/lib/server-images";
import { serverPurchaseTx, shortAddress } from "@/lib/payments";

type Tier = "all" | "starter" | "pro" | "elite";
const TIERS: { id: Tier; label: string; match: (price: number) => boolean }[] = [
  { id: "all", label: "All 90", match: () => true },
  { id: "starter", label: "Starter · 1–5", match: (p) => p <= 5 },
  { id: "pro", label: "Pro · 6–20", match: (p) => p >= 6 && p <= 20 },
  { id: "elite", label: "Elite · 21+", match: (p) => p >= 21 },
];
const PAGE_SIZE = 10;

export const Route = createFileRoute("/servers")({
  head: () => ({ meta: [
    { title: "Servers — STONE Miner" },
    { name: "description", content: "STONE mining servers from 1 TON. Buy a server as an alternative to withdrawal referrals." },
    { property: "og:title", content: "Servers — STONE Miner" },
    { property: "og:description", content: "Choose your mining server and pay from your connected TON wallet." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ServersPage,
});

function ServersPage() {
  const { state, recordPurchase } = useMining();
  const [tonConnectUI] = useTonConnectUI();
  const address = useTonAddress();
  const [tier, setTier] = useState<Tier>("all");
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => tonConnectUI.onModalStateChange((modal) => setModalOpen(modal.status === "opened")), [tonConnectUI]);
  const selected = SERVERS.find((s) => s.id === selectedId);
  const owned = (id: string) => state.serverPurchases.some((p) => p.serverId === id);
  const filtered = SERVERS.filter((s) => (TIERS.find((t) => t.id === tier) ?? TIERS[0])!.match(s.priceTon));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const buy = async () => {
    if (!selected || busy || owned(selected.id)) return;
    setError(null);
    if (!address) {
      setModalOpen(true);
      try { await tonConnectUI.openModal(); } catch { setModalOpen(false); setError("Could not open your wallet. Please try again."); }
      return;
    }
    setBusy(true);
    try {
      const result = await tonConnectUI.sendTransaction(serverPurchaseTx(selected.id));
      if (!result.boc) throw new Error("Wallet did not return a transaction");
      recordPurchase(selected.id, result.boc);
      setSubmitted(true);
    } catch {
      setError("Purchase not completed. Your wallet may have cancelled the transaction. Try again when ready.");
    } finally { setBusy(false); }
  };

  return <AppScreen>
    <UserHeader balance={state.coins} />
    <section className="stone-surface mb-5 p-5" data-enter>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Hardware Fleet</p>
          <h1 className="mt-1 font-display text-3xl font-bold">Mining Servers</h1>
          <p className="mt-1 text-sm text-muted-foreground">Boost 2h yield or unlock withdrawals</p>
        </div>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
          <Cpu className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-border bg-background/65 p-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Active Rigs</p>
          <p className="mt-0.5 font-display text-xl font-bold tabular-nums">{state.serverPurchases.length}</p>
        </div>
        <div className="border-l border-border pl-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Extra Output</p>
          <p className="mt-0.5 font-display text-xl font-bold text-success tabular-nums">+{serverSessionReward(state)} <span className="text-xs font-semibold">{COIN_SYMBOL}/2h</span></p>
        </div>
      </div>
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Server tiers">
        {TIERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tier === item.id}
            onClick={() => { setTier(item.id); setPage(0); }}
            className={`shrink-0 rounded-xl px-3 py-1.5 font-display text-xs font-semibold transition ${
              tier === item.id
                ? "bg-primary text-primary-foreground shadow-peach"
                : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>

    <div className="grid gap-3 md:grid-cols-2" data-enter>
      {visible.map((server) => {
        const isOwned = owned(server.id);
        return <article key={server.id} className="stone-surface flex items-center gap-3.5 p-3.5 transition hover:border-primary/40">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-background/70">
            <img src={serverImages[server.imageIndex]?.url} alt={server.name} className="h-full w-full object-cover" loading="lazy" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-display text-base font-bold">{server.name}</h2>
            </div>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-success tabular-nums">
              <Zap className="h-3.5 w-3.5" /> +{server.sessionReward} {COIN_SYMBOL} / 2h
            </p>
            <p className="mt-1.5 font-display text-sm font-bold text-accent tabular-nums">
              {server.priceTon} TON
            </p>
          </div>
          <Button
            className={isOwned ? "h-10 shrink-0 rounded-xl px-3.5" : "h-10 shrink-0 rounded-xl bg-peach-gradient px-4 font-display text-xs font-bold text-primary-foreground shadow-peach"}
            variant={isOwned ? "secondary" : "default"}
            disabled={isOwned}
            onClick={() => { setSelectedId(server.id); setSubmitted(false); setError(null); }}
          >
            {isOwned ? <><Check className="h-4 w-4" /> Owned</> : <><Wallet className="h-4 w-4" /> Buy</>}
          </Button>
        </article>;
      })}
    </div>

    <div className="mt-6 flex items-center justify-between">
      <Button variant="outline" size="icon" className="rounded-xl" aria-label="Previous servers" disabled={safePage === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}><ChevronLeft /></Button>
      <span className="rounded-xl border border-border bg-card px-4 py-1.5 font-display text-xs font-bold tabular-nums text-muted-foreground">{safePage + 1} / {totalPages}</span>
      <Button variant="outline" size="icon" className="rounded-xl" aria-label="Next servers" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}><ChevronRight /></Button>
    </div>
    <Dialog open={selected != null && !modalOpen} onOpenChange={(open) => { if (!open && !busy) setSelectedId(null); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto" onInteractOutside={(event) => { if (busy) event.preventDefault(); }}>
        <DialogTitle className="font-display">{submitted ? "Transaction submitted" : selected?.name}</DialogTitle>
        <DialogDescription>{submitted ? "Saved on this device. Blockchain confirmation and real payouts are not available yet." : "Approve the server purchase in your TON wallet."}</DialogDescription>
        {selected && <>
          <img src={serverImages[selected.imageIndex]?.url} alt={selected.name} className="mx-auto aspect-square w-36 rounded-xl border border-border object-cover" />
          <dl className="space-y-2.5 rounded-xl border border-border bg-background/70 p-3.5 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Price</dt><dd className="font-display font-bold text-accent">{selected.priceTon} TON</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Extra per 2h</dt><dd className="font-display font-bold text-success">+{selected.sessionReward} {COIN_SYMBOL}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Wallet</dt><dd className="font-mono text-xs">{address ? shortAddress(address) : "Not connected"}</dd></div>
          </dl>
          <p className="text-xs text-muted-foreground">This replaces referrals only, not the withdrawal fee. Your wallet may charge an additional network fee.</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {submitted ? <Button className="rounded-xl" onClick={() => setSelectedId(null)}><Check /> Done</Button> : <Button className="h-12 rounded-xl bg-peach-gradient font-display font-bold text-primary-foreground shadow-peach" disabled={busy} onClick={buy}>{busy ? <Loader2 className="animate-spin" /> : <Wallet />}{busy ? "Waiting for wallet…" : address ? `Pay ${selected.priceTon} TON` : "Connect wallet"}</Button>}
        </>}
      </DialogContent>
    </Dialog>
  </AppScreen>;
}