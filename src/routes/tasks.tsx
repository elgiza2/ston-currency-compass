import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Rocket, Send, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AppScreen } from "@/components/gram/AppScreen";
import { GramMark } from "@/components/gram/GramMark";
import { UserHeader } from "@/components/gram/UserHeader";
import { useMining } from "@/hooks/use-mining";
import { pricesQuery } from "@/lib/gram-price";
import { COIN_SYMBOL, TASK_USD, usdToCoins } from "@/lib/mining";
import { TASKS, type GramTask } from "@/lib/tasks";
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

  return (
    <AppScreen>
      <UserHeader balance={state.coins} />

      <section className="mb-6 flex flex-wrap items-end justify-between gap-3" data-enter>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Bounties</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Tasks</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {left === 0 ? "All tasks completed" : `${left} available · $${TASK_USD} in ${COIN_SYMBOL} each`}
          </p>
        </div>
        <span className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold tabular-nums text-accent">
          {completedCount} / {TASKS.length} done
        </span>
      </section>

      <ul className="grid gap-3 md:grid-cols-2" data-enter>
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
    <li className="stone-surface flex items-center gap-3.5 p-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-accent ring-1 ring-primary/25">
        {task.kind === "channel" ? (
          <Send className="h-5 w-5 -translate-x-px" />
        ) : task.kind === "group" ? (
          <Users className="h-5 w-5" />
        ) : (
          <Rocket className="h-5 w-5" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{task.title}</p>
        <p className="truncate text-xs text-muted-foreground">{task.handle}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-bold tabular-nums text-foreground">
            <GramMark className="h-3 w-3 text-accent" />
            +{reward.toFixed(1)} {COIN_SYMBOL}
          </span>
          <span className="font-semibold text-success">≈ ${TASK_USD}</span>
        </div>
      </div>
      <Button
        type="button"
        onClick={onClick}
        disabled={done || phase === "checking" || reward <= 0}
        className="h-10 shrink-0 rounded-xl bg-peach-gradient px-4 text-xs font-bold text-primary-foreground shadow-peach disabled:bg-secondary disabled:bg-none disabled:text-muted-foreground disabled:shadow-none"
        data-ready={phase === "ready" && !done}
      >
        {done ? <Check className="h-4 w-4" /> : phase === "checking" ? "Checking…" : phase === "ready" ? "Claim" : "Start"}
      </Button>
    </li>
  );
}