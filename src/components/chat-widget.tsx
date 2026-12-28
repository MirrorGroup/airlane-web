import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";

import { useI18n } from "@/i18n";
import type { Locale } from "@/i18n/config";

const CHAT_URL = "https://chatbuddy.airlane.cloud";
// Public website token of the "AirLane 网页" inbox; it is meant to ship in the page.
const CHAT_TOKEN = "EwJ4RdH5VwW2VygC3wJNxAPw";
const LOAD_DELAY_MS = 3000;

const CHAT_LOCALE: Record<Locale, string> = {
  zh: "zh_CN",
  "zh-TW": "zh_TW",
  en: "en",
  ru: "ru",
  de: "de",
  fr: "fr",
  it: "it",
  es: "es",
};

type ChatWindow = Window & {
  chatwootSettings?: Record<string, unknown>;
  chatwootSDK?: { run: (options: { websiteToken: string; baseUrl: string }) => void };
  $chatwoot?: {
    setLocale: (locale: string) => void;
    toggleBubbleVisibility: (visibility: "show" | "hide") => void;
  };
};

let scriptRequested = false;

/** Support chat bubble. Loads after the page is idle; if the chat server is down, nothing shows. */
export function ChatWidget() {
  const { locale } = useI18n();
  const hidden = useLocation({ select: (l) => l.pathname.endsWith("/admin") });
  const chatLocale = CHAT_LOCALE[locale];

  useEffect(() => {
    const w = window as ChatWindow;
    const apply = () => {
      w.$chatwoot?.setLocale(chatLocale);
      w.$chatwoot?.toggleBubbleVisibility(hidden ? "hide" : "show");
    };
    apply();
    window.addEventListener("chatwoot:ready", apply);

    let timer: number | undefined;
    if (!scriptRequested && !hidden) {
      timer = window.setTimeout(() => {
        scriptRequested = true;
        w.chatwootSettings = { position: "right", type: "standard", locale: chatLocale };
        const script = document.createElement("script");
        script.src = `${CHAT_URL}/packs/js/sdk.js`;
        script.async = true;
        script.onload = () => w.chatwootSDK?.run({ websiteToken: CHAT_TOKEN, baseUrl: CHAT_URL });
        document.head.appendChild(script);
      }, LOAD_DELAY_MS);
    }
    return () => {
      window.removeEventListener("chatwoot:ready", apply);
      window.clearTimeout(timer);
    };
  }, [chatLocale, hidden]);

  return null;
}
