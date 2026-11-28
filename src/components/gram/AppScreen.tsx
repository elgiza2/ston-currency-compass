import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { BottomNav } from "./BottomNav";
import { useReferrals } from "@/hooks/use-referrals";

export function AppScreen({ children, home = false }: { children: ReactNode; home?: boolean }) {
  useReferrals();
  const screen = useRef<HTMLDivElement>(null);
  const location = useLocation();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations = Array.from(screen.current?.querySelectorAll("[data-enter]") ?? []).map((element, index) =>
      element.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 400, delay: index * 40, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
    return () => animations.forEach((animation) => animation.cancel());
  }, [location.pathname]);
  return (
    <div ref={screen} className={`stone-app ${home ? "is-home" : "is-content"}`}>
      <main className="stone-main">
        <div className="relative z-10">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
