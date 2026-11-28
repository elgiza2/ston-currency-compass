import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Check, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramMark } from "@/components/gram/GramMark";
import { UserHeader } from "@/components/gram/UserHeader";
import { useMining } from "@/hooks/use-mining";
import { pricesQuery } from "@/lib/gram-price";
import { COIN_SYMBOL, TASK_USD, usdToCoins } from "@/lib/mining";
import { TASKS, type GramTask } from "@/lib/tasks";
import { rewardImages } from "@/lib/reward-images";
import { haptic, openTelegramLink } from "@/lib/telegram";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — STONE Miner" },
      { name: "description", content: "Complete partner and community tasks to earn STON rewards at live prices." },
      { property: "og:title", content: "Tasks — STONE Miner" },
      { property: "og:description", content: "Complete partner and community tasks to earn STON rewards at live prices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(pricesQuery),
  component: TasksPage,
});

function TasksPage() {
  const { data: prices } = useSuspenseQuery(pricesQuery);
  const reward = usdToCoins(TASK_USD, prices.coin);
  const { state, completeTaskReward } = useMining();
  const completedCount = TASKS.filter((t) => state.completedTasks.includes(t.id)).length;
  const left = TASKS.filter((t) => !state.completedTasks.includes(t.id)).length;
  const completionPct = TASKS.length > 0 ? Math.round((completedCount / TASKS.length) * 100) : 0;

  return (
    <AppScreen>
      <UserHeader balance={state.coins} />

      <section className="stone-surface mb-5 p-5" data-enter>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">Bounty Board</p>
            <h1 className="mt-1 font-display text-3xl font-bold">Tasks</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {left === 0 ? "All tasks completed" : `${left} open · $${TASK_USD} in ${COIN_SYMBOL} per task`}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 px-3.5 py-2 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Total Pool</p>
            <p className="font-display text-lg font-bold text-accent tabular-nums">${TASKS.length * TASK_USD}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">Progress</span>
            <span className="font-display font-bold tabular-nums text-foreground">{completedCount} / {TASKS.length} completed</span>
          </div>
          <div className="stone-progress">
            <div style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      </section>

      <ul className="flex flex-col gap-3" data-enter>
        {TASKS.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            reward={reward}
            done={state.completedTasks.includes(task.id)}
            onComplete={() => completeTaskReward(task.id, reward)}
          />
        ))}
      </ul>
    </AppScreen>
  );
}

type Phase = "idle" | "checking" | "ready";

function TaskCard({
  task,
  reward,
  done,
  onComplete,
}: {
  task: GramTask;
  reward: number;
  done: boolean;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (phase !== "checking") return;
    const id = setTimeout(() => setPhase("ready"), 6000);
    return () => clearTimeout(id);
  }, [phase]);

  const onClick = () => {
    haptic("light");
    if (done) return;
    if (phase === "ready") {
      onComplete();
      haptic("heavy");
      return;
    }
    openTelegramLink(task.url);
    setPhase("checking");
  };

  return (
    <li className={`stone-surface flex items-center gap-3.5 p-4 transition ${done ? "opacity-70" : "hover:border-primary/40"}`}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70">
        <img src={(task.kind === "app" ? rewardImages.pass : rewardImages.plane).url} alt="" className="h-10 w-10 object-contain" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-display text-sm font-bold">{task.title}</p>
          {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{task.handle}</p>
        <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-xs">
          <span className="inline-flex items-center gap-1 font-display font-bold tabular-nums text-foreground">
            <GramMark className="h-3 w-3 text-primary" />
            +{reward.toFixed(1)} {COIN_SYMBOL}
          </span>
          <span className="text-border">|</span>
          <span className="font-semibold text-success">${TASK_USD}</span>
        </div>
      </div>
      <Button
        type="button"
        onClick={onClick}
        disabled={done || phase === "checking" || reward <= 0}
        className={
          done
            ? "h-10 shrink-0 rounded-xl border border-success/30 bg-success/15 px-3.5 text-xs font-bold text-success shadow-none"
            : "h-10 shrink-0 rounded-xl bg-peach-gradient px-4 font-display text-xs font-bold text-primary-foreground shadow-peach disabled:bg-secondary disabled:bg-none disabled:text-muted-foreground disabled:shadow-none"
        }
        data-ready={phase === "ready" && !done}
      >
        {done ? <><Check className="h-3.5 w-3.5" /> Done</> : phase === "checking" ? <><Clock className="h-3.5 w-3.5 animate-pulse" /> Checking</> : phase === "ready" ? "Claim" : <>Open <ArrowUpRight className="h-3.5 w-3.5" /></>}
      </Button>
    </li>
  );
}