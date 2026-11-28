import { cn } from "@/lib/utils";
import coin from "@/assets/stone/game-coin.webp.asset.json";

/** Big metallic GRAM coin. `active` adds a slow spin to the ticked ring. */
export function GramCoin({ active = false, className }: { active?: boolean; className?: string }) {
  return <div className={cn("relative aspect-square w-full", active && "animate-coin-float", className)}>
    <img src={coin.url} alt="STONE STON coin" className="h-full w-full object-contain" />
  </div>;
}
