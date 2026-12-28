import { useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { useI18n } from "@/i18n";
import type { Locale } from "@/i18n/config";

const CHAT_URL = "https://chatbuddy.airlane.cloud";
// Public website token of the "AirLane 网页" inbox; it is meant to ship in the page.
const CHAT_TOKEN = "EwJ4RdH5VwW2VygC3wJNxAPw";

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
    toggle: (state: "open" | "close") => void;
    setLocale: (locale: string) => void;
    toggleBubbleVisibility: (visibility: "show" | "hide") => void;
  };
};

// Smaller than Chatwoot's default (400x640, full screen on phones). The matching text size is set
// inside the chat window itself, on the chat server (deploy/welcome.html.erb).
const WINDOW_CSS = `
@media (min-width: 668px) {
  .woot-widget-holder:not(.has-unread-view) {
    width: 340px !important;
    max-height: 540px !important;
  }
}
@media (max-width: 667px) {
  .woot-widget-holder:not(.has-unread-view):not(.woot--hide) {
    top: auto !important;
    right: 12px !important;
    bottom: 12px !important;
    width: min(340px, calc(100% - 24px)) !important;
    height: min(560px, calc(100% - 24px)) !important;
    border-radius: 16px !important;
  }
}`;

let scriptRequested = false;

/**
 * Support chat bubble. Our own button shows with the page; the chat itself loads in the background
 * once the page is done and then takes over. If the chat server is down, the button goes away.
 */
export function ChatWidget() {
  const { locale } = useI18n();
  const hidden = useLocation({ select: (l) => l.pathname.endsWith("/admin") });
  const chatLocale = CHAT_LOCALE[locale];
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const [clicked, setClicked] = useState(false);
  const openWhenReady = useRef(false);

  const load = useCallback(() => {
    if (scriptRequested) return;
    scriptRequested = true;
    const w = window as ChatWindow;
    w.chatwootSettings = { position: "right", type: "standard", locale: chatLocale };
    const script = document.createElement("script");
    script.src = `${CHAT_URL}/packs/js/sdk.js`;
    script.async = true;
    script.onload = () => w.chatwootSDK?.run({ websiteToken: CHAT_TOKEN, baseUrl: CHAT_URL });
    script.onerror = () => setState("failed");
    document.head.appendChild(script);
  }, [chatLocale]);

  useEffect(() => {
    const onReady = () => {
      setState("ready");
      if (openWhenReady.current) (window as ChatWindow).$chatwoot?.toggle("open");
      openWhenReady.current = false;
    };
    window.addEventListener("chatwoot:ready", onReady);
    return () => window.removeEventListener("chatwoot:ready", onReady);
  }, []);

  useEffect(() => {
    if (state !== "ready") return;
    const chat = (window as ChatWindow).$chatwoot;
    chat?.setLocale(chatLocale);
    chat?.toggleBubbleVisibility(hidden ? "hide" : "show");
  }, [state, chatLocale, hidden]);

  // Let the page finish first, so the chat never slows it down.
  useEffect(() => {
    if (hidden) return;
    let timer: number | undefined;
    const soon = () => {
      timer = window.setTimeout(load, 200);
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      window.removeEventListener("load", soon);
      window.clearTimeout(timer);
    };
  }, [hidden, load]);

  return (
    <>
      <style>{WINDOW_CSS}</style>
      {!hidden && state === "waiting" && (
        <button
          type="button"
          aria-label={locale.startsWith("zh") ? "在线客服" : "Support chat"}
          aria-busy={clicked}
          onClick={() => {
            openWhenReady.current = true;
            setClicked(true);
            load();
          }}
          className="fixed bottom-5 right-5 z-40 flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-0 p-0"
          style={{ background: "#2563eb", boxShadow: "0 8px 24px #00000029" }}
        >
          {/* Same icon as Chatwoot's own bubble, so the switch is not visible. */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 240 240"
            aria-hidden="true"
            className={clicked ? "animate-pulse" : undefined}
          >
            <path
              fill="#fff"
              d="M240.808 240.808H122.123C56.6994 240.808 3.45695 187.562 3.45695 122.122C3.45695 56.7031 56.6994 3.45697 122.124 3.45697C187.566 3.45697 240.808 56.7031 240.808 122.122V240.808Z"
            />
          </svg>
        </button>
      )}
    </>
  );
}
