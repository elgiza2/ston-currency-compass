import { Link, useLocation } from "@tanstack/react-router";
import { ListChecks, Server, UserRoundPlus, WalletCards } from "lucide-react";
import type { ReactNode } from "react";
import { GramMark } from "./GramMark";

const items: { to: "/" | "/tasks" | "/refer" | "/wallet" | "/servers"; label: string; icon: ReactNode }[] = [
  { to: "/", label: "Home", icon: <GramMark className="h-5 w-5 [&_path:last-child]:group-data-[status=active]:stroke-primary" /> },
  { to: "/tasks", label: "Tasks", icon: <ListChecks className="h-5 w-5" /> },
  { to: "/refer", label: "Refer", icon: <UserRoundPlus className="h-5 w-5" /> },
  { to: "/servers", label: "Servers", icon: <Server className="h-5 w-5" /> },
  { to: "/wallet", label: "Wallet", icon: <WalletCards className="h-5 w-5" /> },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const normalized = pathname === "/index" ? "/" : pathname;
  const activeIndex = items.findIndex((item) => item.to === normalized);

  return (
    <nav aria-label="Quick navigation" className="stone-dock-wrap">
      <div className="stone-dock relative">
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-[5px] left-[5px] rounded-[1rem] bg-primary shadow-peach transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: "calc((100% - 10px) / 5)",
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          />
        )}
        <ul className="relative z-10 grid grid-cols-5">
          {items.map((item, index) => {
            const active = index === activeIndex;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  data-status={active ? "active" : undefined}
                  className="group flex flex-col items-center gap-1 rounded-[1rem] py-2 text-[11px] font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground active:scale-95 data-[status=active]:text-primary-foreground"
                  activeOptions={{ exact: true }}
                >
                  <span className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[status=active]:-translate-y-0.5 group-data-[status=active]:scale-110">
                    {item.icon}
                  </span>
                  <span className="transition-transform duration-200 group-data-[status=active]:font-bold">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
