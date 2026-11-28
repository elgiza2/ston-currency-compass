export interface GramTask {
  id: string;
  title: string;
  handle: string;
  url: string;
  kind: "channel" | "group" | "app";
}

export const TASKS: GramTask[] = [
  {
    id: "join-community",
    title: "Join STONE community",
    handle: "@stonerno",
    url: "https://t.me/stonerno",
    kind: "channel",
  },
  {
    id: "mikasa-community",
    title: "Join Mikasa community",
    handle: "@oraien",
    url: "https://t.me/oraien",
    kind: "channel",
  },
  {
    id: "mikasa-app",
    title: "Open Mikasa app",
    handle: "@micaxabot",
    url: "https://t.me/micaxabot?startapp",
    kind: "app",
  },
  {
    id: "mikasa-group",
    title: "Join Mikasa group",
    handle: "Telegram Group",
    url: "https://t.me/+k5_D5woQkGdkYzI0",
    kind: "group",
  },
  {
    id: "nors-app",
    title: "Open Nors app",
    handle: "@sramaibot",
    url: "https://t.me/sramaibot?startapp",
    kind: "app",
  },
  {
    id: "nors-community",
    title: "Join Nors community",
    handle: "@norsiio",
    url: "https://t.me/norsiio",
    kind: "channel",
  },
];