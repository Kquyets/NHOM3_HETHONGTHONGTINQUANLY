"use client";

import { useEffect, useState } from "react";
import { DeviceMobile, DownloadSimple, X } from "@phosphor-icons/react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "hmanagers_pwa_install_dismissed";

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      setDismissed(false);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore SW registration failure on unsupported origins
      });
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      setInstalling(true);
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } finally {
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  if (!deferredPrompt || dismissed) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        left: 16,
        zIndex: 90,
        maxWidth: 320,
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: 12,
        padding: "10px 14px",
        boxShadow: "0 10px 25px rgba(0,0,0,0.22)",
        display: "flex",
        alignItems: "center",
        gap: 10,
      }}
      role="region"
      aria-label="Cài đặt ứng dụng PWA"
    >
      <DeviceMobile size={24} style={{ color: "var(--color-primary)", flexShrink: 0 }} />
      <div style={{ flex: 1, fontSize: "var(--text-xs)" }}>
        <div style={{ fontWeight: 700 }}>Cài ứng dụng HManagers</div>
        <div className="text-muted" style={{ fontSize: 11 }}>
          Thêm vào màn hình chính để nhận thông báo hóa đơn tức thì.
        </div>
      </div>
      <button
        type="button"
        className="btn-primary"
        style={{ padding: "5px 10px", fontSize: 11, whiteSpace: "nowrap" }}
        disabled={installing}
        onClick={() => void handleInstall()}
      >
        <DownloadSimple size={13} /> Cài đặt
      </button>
      <button type="button" className="btn-ghost" style={{ padding: 4 }} onClick={handleDismiss} aria-label="Ẩn gợi ý cài đặt">
        <X size={13} />
      </button>
    </div>
  );
}
