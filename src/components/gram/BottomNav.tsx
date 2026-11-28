import { Link } from "@tanstack/react-router";
import { ListChecks, Server, UserRoundPlus, WalletCards } from "lucide-react";
import type { ReactNode } from "react";
import { GramMark } from "./GramMark";

const items: { to: "/" | "/tasks" | "/refer" | "/wallet" | "/servers"; label: string; icon: ReactNode; dot?: boolean }[] = [
  { to: "/", label: "Home", icon: <GramMark className="h-5 w-5" /> },
  { to: "/tasks", label: "Tasks", icon: <ListChecks className="h-5 w-5" />, dot: true },
  { to: "/refer", label: "Refer", icon: <UserRoundPlus className="h-5 w-5" /> },
  { to: "/servers", label: "Servers", icon: <Server className="h-5 w-5" /> },
  { to: "/wallet", label: "Wallet", icon: <WalletCards className="h-5 w-5" />, dot: true },
];

export function BottomNav() {
  return (
    <nav aria-label="Quick navigation" className="stone-dock-wrap">
      <ul className="stone-dock grid grid-cols-5 gap-1">
        {items.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="group relative flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold text-muted-foreground transition-all data-[status=active]:bg-primary/15 data-[status=active]:text-accent"
              activeOptions={{ exact: true }}
            >
              <span className="relative">
                {item.icon}
                {item.dot && (
                  <span className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-primary ring-2 ring-card" />
                )}
              </span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
