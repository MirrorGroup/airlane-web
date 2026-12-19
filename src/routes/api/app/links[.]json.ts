import { createFileRoute } from "@tanstack/react-router";

/**
 * Remote-config links for the desktop client — the single source of
 * truth for "where do our official channels live" (support menu,
 * update prompts, community links). Also consumable by the site
 * footer so both stay in sync without dual edits.
 */
const LINKS = {
  version: 1,
  links: [
    { key: "github", url: "https://github.com/MirrorGroup/AirLane-releases", label: "GitHub" },
    { key: "telegram", url: "https://t.me/airlanecloud", label: "Telegram" },
    { key: "x", url: "https://x.com/MirrorspeedVPN", label: "X · @MirrorspeedVPN" },
    { key: "airlane", url: "https://www.airlane.cloud", label: "airlane.cloud" },
    { key: "poolvip", url: "https://poolvip.airlane.cloud", label: "poolvip" },
  ],
};

export const Route = createFileRoute("/api/app/links.json")({
  server: {
    handlers: {
      GET: async () =>
        new Response(JSON.stringify(LINKS), {
          status: 200,
          headers: {
            "content-type": "application/json",
            // Edge-cached 5 min; clients revalidate cheaply on startup.
            "cache-control": "public, s-maxage=300, stale-while-revalidate=3600",
          },
        }),
    },
  },
});
