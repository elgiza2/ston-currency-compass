import { describe, expect, it } from "vitest";
import {
  COIN_SYMBOL,
  checkWithdrawal,
  claimWelcome,
  creditWelcomeBalance,
  coinsToGram,
  convertCoins,
  initialMiningState,
  MIN_WITHDRAWAL,
  REFERRAL_USD,
  TASK_USD,
  usdToCoins,
  WELCOME_USD,
  WITHDRAWAL_FEE,
  WITHDRAWAL_REFERRALS,
  SERVERS,
  recordServerPurchase,
  nextSessionReward,
  serverSessionReward,
} from "./mining";
import { PAYMENT_ADDRESS, serverPurchaseTx } from "./payments";

const ready = { balance: 1, feePaid: true, referrals: 3, adsWatched: 500 };

describe("withdrawal rules", () => {
  it("uses STON as the coin symbol and retains withdrawal rules", () => {
    expect(COIN_SYMBOL).toBe("STON");
    expect(MIN_WITHDRAWAL).toBe(0);
    expect(WITHDRAWAL_FEE).toBe(0.3);
    expect(WITHDRAWAL_REFERRALS).toBe(3);
  });

  it("asks for the fee first", () => {
    expect(checkWithdrawal({ balance: 0, feePaid: false, referrals: 0 }).nextStep).toBe("fee");
  });

  it("asks for 3 invites after the fee is paid", () => {
    expect(checkWithdrawal({ ...ready, referrals: 2 }).nextStep).toBe("invites");
    expect(checkWithdrawal({ ...ready, referrals: 2 }).allowed).toBe(false);
  });

  it("accepts a purchased server instead of referrals", () => {
    expect(checkWithdrawal({ balance: 0.01, feePaid: true, referrals: 0, adsWatched: 500, purchasedServer: true }).allowed).toBe(true);
    expect(checkWithdrawal({ balance: 0.01, feePaid: true, referrals: 0, adsWatched: 500, purchasedServer: false }).nextStep).toBe("invites");
  });

  it("a purchased server does not replace the 0.3 GRAM fee", () => {
    expect(checkWithdrawal({ balance: 1, feePaid: false, referrals: 0, purchasedServer: true }).nextStep).toBe("fee");
  });

  it.each(["STON", "GRAM"])("allows any positive %s amount after conditions", () => {
    expect(checkWithdrawal({ ...ready, balance: 0.000000001 }).allowed).toBe(true);
    expect(checkWithdrawal({ ...ready, balance: 0.99 }).allowed).toBe(true);
    expect(checkWithdrawal({ ...ready, balance: 0 }).allowed).toBe(false);
    expect(checkWithdrawal({ ...ready, balance: Number.NaN }).allowed).toBe(false);
  });
});

describe("ads condition", () => {
  it("requires 500 ads after the fee and before invites", () => {
    expect(checkWithdrawal({ ...ready, adsWatched: 499 }).nextStep).toBe("ads");
    expect(checkWithdrawal({ ...ready, adsWatched: 500, referrals: 0 }).nextStep).toBe("invites");
    expect(checkWithdrawal({ ...ready, feePaid: false, adsWatched: 0 }).nextStep).toBe("fee");
  });
});

describe("purchased servers", () => {
  it("starts at 1 TON and offers 90 server levels", () => {
    expect(SERVERS).toHaveLength(90);
    expect(SERVERS[0]?.priceTon).toBe(1);
    expect(SERVERS[0]?.name).toBe("STONE Rig 01");
    expect(SERVERS[1]?.priceTon).toBe(2);
  });
  it("adds 0.5 STON per TON per two-hour session", () => {
    const first = recordServerPurchase(initialMiningState(0), { serverId: "server-1", boc: "wallet-result-1", submittedAt: 0 });
    expect(serverSessionReward(first)).toBe(0.5);
    expect(nextSessionReward(first, 0)).toBe(1);
    const second = recordServerPurchase(initialMiningState(0), { serverId: "server-2", boc: "wallet-result-2", submittedAt: 0 });
    expect(serverSessionReward(second)).toBe(1);
  });
  it("sends exactly 1 TON to the payment address for the first server", () => {
    expect(serverPurchaseTx("server-1").messages).toEqual([{ address: PAYMENT_ADDRESS, amount: "1000000000" }]);
    expect(serverPurchaseTx("server-2").messages[0]?.amount).toBe("2000000000");
    expect(() => serverPurchaseTx("unknown")).toThrow();
  });
  it("does not record cancelled or duplicated purchases", () => {
    const state = initialMiningState(0);
    expect(recordServerPurchase(state, { serverId: "server-1", boc: "", submittedAt: 0 })).toBe(state);
    const purchase = { serverId: "server-1", boc: "wallet-result", submittedAt: 0 };
    const once = recordServerPurchase(state, purchase);
    expect(recordServerPurchase(once, purchase).serverPurchases).toHaveLength(1);
  });
});

describe("rewards", () => {
  it("prices the welcome gift at $72", () => {
    expect(WELCOME_USD).toBe(72);
  });

  it("pays $5 per task", () => expect(TASK_USD).toBe(5));
  it("pays $7 per qualified referral", () => expect(REFERRAL_USD).toBe(7));
  it("automatically credits $72 once at the live price", () => {
    const state = initialMiningState(0);
    expect(creditWelcomeBalance(state, null)).toBe(state);
    const credited = creditWelcomeBalance(state, 2);
    expect(credited.coins).toBe(36);
    expect(credited.welcomeClaimed).toBe(true);
    expect(creditWelcomeBalance(credited, 1).coins).toBe(36);
  });

  it("pays USD rewards in coins at the live price", () => {
    expect(usdToCoins(7, 0.1)).toBe(70);
    expect(usdToCoins(7, null)).toBe(0);
  });

  it("gives the welcome gift only once", () => {
    const once = claimWelcome(initialMiningState(0), 70);
    expect(once.coins).toBe(70);
    expect(claimWelcome(once, 70).coins).toBe(70);
  });
});

describe("conversion to GRAM", () => {
  it("converts coins to GRAM at live prices", () => {
    expect(coinsToGram(100, 0.1, 2)).toBe(5);
    const s = convertCoins({ ...initialMiningState(0), coins: 100 }, 100, 0.1, 2);
    expect(s.coins).toBe(0);
    expect(s.gram).toBe(5);
  });
});