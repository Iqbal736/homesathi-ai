"use client";

import { Download, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    if (window.localStorage.getItem("homesathi_pwa_dismissed") === "1") {
      setDismissed(true);
      return;
    }

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    const ua = window.navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(ua)) {
      setIsIosHint(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosHint)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem("homesathi_pwa_dismissed", "1");
    } catch {
      // ignore
    }
  };

  return (
    <div className="mb-4 bg-gradient-to-r from-[#FFF3EB] to-[#FDE8DB] border border-[#F2D1BE] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 shadow-sm">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="p-2 rounded-xl bg-terracotta-500 text-white shrink-0">
          <Smartphone className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#26201B] truncate">
            Install HomeSathi on Your Phone
          </p>
          <p className="text-[11px] text-[#5D4F44]">
            {deferredPrompt
              ? "Add to your home screen for instant 1-tap kitchen & kids access."
              : "Tap Share → Add to Home Screen in Safari to use like a phone app."}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            onClick={async () => {
              await deferredPrompt.prompt();
              const choice = await deferredPrompt.userChoice;
              if (choice.outcome === "accepted") {
                setDeferredPrompt(null);
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold transition"
          >
            <Download className="w-3.5 h-3.5" /> Install
          </button>
        )}
        <button
          onClick={dismiss}
          className="p-1.5 rounded-lg hover:bg-black/5 text-[#6E6054]"
          aria-label="Dismiss install banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
