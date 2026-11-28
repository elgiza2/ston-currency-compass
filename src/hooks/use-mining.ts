import { useCallback, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { pricesQuery } from "@/lib/gram-price";
import { getTelegramUser } from "@/lib/telegram";
import {
  claimSession,
  claimWelcome,
  creditWelcomeBalance,
  completeTask,
  convertCoins,
  initialMiningState,
  recordServerPurchase,
  startSession,
  type MiningState,
} from "@/lib/mining";

const KEY = "stone-game-v1";

const load = (): MiningState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initialMiningState(), ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return initialMiningState();
};

/** Local game state (read after hydration). */
export const useMining = () => {
  const { data: prices } = useQuery(pricesQuery);
  const [state, setState] = useState<MiningState>(() => initialMiningState(0));
  const [now, setNow] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(load());
    setNow(Date.now());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || state.sessionStartedAt == null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ready, state.sessionStartedAt]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }, [state, ready]);

  useEffect(() => {
    if (!ready) return;
    const telegramId = getTelegramUser()?.id ?? null;
    setState((s) => creditWelcomeBalance(s, prices?.coin ?? null, telegramId));
  }, [ready, prices?.coin]);

  const start = useCallback(() => setState((s) => startSession(s, Date.now())), []);
  const claim = useCallback(() => setState((s) => claimSession(s, Date.now())), []);
  const claimWelcomeGift = useCallback((coins: number) => setState((s) => claimWelcome(s, coins)), []);
  const completeTaskReward = useCallback(
    (taskId: string, coins: number) => setState((s) => completeTask(s, taskId, coins)),
    [],
  );
  const convert = useCallback(
    (amount: number, coinUsd: number | null, gramUsd: number | null) =>
      setState((s) => convertCoins(s, amount, coinUsd, gramUsd)),
    [],
  );
  const markFeePaid = useCallback(() => setState((s) => ({ ...s, feePaid: true })), []);
  const watchAd = useCallback(() => setState((s) => ({ ...s, adsWatched: s.adsWatched + 1 })), []);
  const dismissWelcomeIntro = useCallback(() => setState((s) => ({ ...s, welcomeIntroSeen: true })), []);
  const recordPurchase = useCallback((serverId: string, boc: string) => setState((s) => recordServerPurchase(s, { serverId, boc, submittedAt: Date.now() })), []);

  return { state, now, ready, start, claim, claimWelcomeGift, completeTaskReward, convert, markFeePaid, recordPurchase, watchAd, dismissWelcomeIntro };
};