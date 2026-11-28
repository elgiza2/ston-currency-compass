import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getTelegramUser, type TgUser } from "@/lib/telegram";
import { COIN_SYMBOL } from "@/lib/mining";
import { GramMark } from "./GramMark";

export function UserHeader({ balance }: { balance: number }) {
  const [user, setUser] = useState<TgUser | null>(null);
  useEffect(() => setUser(getTelegramUser()), []);

  const name = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "Miner";
  const handle = user?.username ? `@${user.username}` : "STONE miner";

  return (
    <header className="mb-6 flex items-center justify-between gap-3" data-enter>
      <div className="flex min-w-0 items-center gap-2.5">
        {user?.photo_url ? (
          <img
            src={user.photo_url}
            alt={name}
            className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-border"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-sm font-bold text-accent ring-1 ring-primary/30">
            {name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-bold leading-tight">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{handle}</p>
        </div>
      </div>

      <Link
        to="/wallet"
        className="flex min-w-0 shrink-0 items-center gap-2 rounded-full border border-border bg-card/90 py-1.5 pl-2 pr-3 shadow-sm transition hover:border-primary/40"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 text-accent">
          <GramMark className="h-3.5 w-3.5" />
        </span>
        <span className="max-w-[130px] truncate text-xs font-bold tabular-nums">
          {balance.toLocaleString("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 })} <span className="text-accent">{COIN_SYMBOL}</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
      </Link>
    </header>
  );
}