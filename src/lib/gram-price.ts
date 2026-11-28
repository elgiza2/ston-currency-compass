import { queryOptions, useQuery } from "@tanstack/react-query";

/** GRAM is the native TON asset on STON.fi; STON is the in-game coin's market. */
const STON_ASSET = "https://api.ston.fi/v1/assets/";
export const GRAM_ADDRESS = "EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c";
export const COIN_ADDRESS = "EQA2kCVNwVsil2EM2mB0SkXytxCqQjS4mttjDpnXmwG9T6bO";

export const GRAM_SWAP_URL =
  "https://app.ston.fi/swap?chartVisible=false&ft=GRAM&tt=STON&fa=%221%22";

export interface Prices {
  gram: number | null;
  coin: number | null;
  updatedAt: number;
}

const fetchAssetUsd = async (address: string): Promise<number | null> => {
  try {
    const res = await fetch(STON_ASSET + address, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      asset?: { dex_price_usd?: string; third_party_price_usd?: string };
    };
    const raw = json.asset?.dex_price_usd ?? json.asset?.third_party_price_usd;
    const usd = raw != null ? Number(raw) : NaN;
    return Number.isFinite(usd) && usd > 0 ? usd : null;
  } catch {
    return null;
  }
};

export const fetchPrices = async (): Promise<Prices> => {
  const [gram, coin] = await Promise.all([fetchAssetUsd(GRAM_ADDRESS), fetchAssetUsd(COIN_ADDRESS)]);
  return { gram, coin, updatedAt: Date.now() };
};

export const pricesQuery = queryOptions({
  queryKey: ["prices"],
  queryFn: fetchPrices,
  refetchInterval: 30_000,
  staleTime: 60_000,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
});

/** Uses the SSR-serialized loader prices on first paint to avoid hydration mismatches and page flashes. */
export const usePrices = (initialData: Prices): Prices => {
  const { data } = useQuery({
    ...pricesQuery,
    initialData,
    initialDataUpdatedAt: initialData.updatedAt,
  });
  return data;
};

export const formatUsd = (value: number) =>
  `$${value.toLocaleString("en-US", {
    minimumFractionDigits: value >= 1 ? 2 : 4,
    maximumFractionDigits: value >= 1 ? 2 : 6,
  })}`;