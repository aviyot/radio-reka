"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import packageJson from "../package.json";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

let hasRegisteredSW = false;

const subscribeOnline = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

const getOnlineSnapshot = () =>
  typeof navigator !== "undefined" ? navigator.onLine : true;

const getServerOnlineSnapshot = () => true;

const getInstalledSnapshot = () => {
  if (typeof window === "undefined") return false;
  const isStandalone = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isInStandaloneMode =
    (window.navigator as NavigatorWithStandalone).standalone === true;
  return isStandalone || (isIOS && isInStandaloneMode);
};

const getServerInstalledSnapshot = () => false;

const subscribeInstalled = (callback: () => void) => {
  const mediaQuery = window.matchMedia?.("(display-mode: standalone)");
  window.addEventListener("appinstalled", callback);
  mediaQuery?.addEventListener?.("change", callback);
  return () => {
    window.removeEventListener("appinstalled", callback);
    mediaQuery?.removeEventListener?.("change", callback);
  };
};

export const usePWA = () => {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const isInstalled = useSyncExternalStore(
    subscribeInstalled,
    getInstalledSnapshot,
    getServerInstalledSnapshot,
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const isProduction = useMemo(() => process.env.NODE_ENV === "production", []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || hasRegisteredSW) return;

    const registerServiceWorker = async () => {
      if (hasRegisteredSW) return;
      hasRegisteredSW = true;
      try {
        await navigator.serviceWorker.register(
          `/sw.js?v=${packageJson.version}`,
        );
      } catch (registrationError) {
        hasRegisteredSW = false;
        console.warn("SW registration failed:", registrationError);
      }
    };

    const unregisterServiceWorkers = async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map((registration) => registration.unregister()),
      );
    };

    if (isProduction) {
      if (document.readyState === "complete") {
        void registerServiceWorker();
      } else {
        window.addEventListener("load", registerServiceWorker);
      }
    } else {
      void unregisterServiceWorkers();
    }

    return () => {
      window.removeEventListener("load", registerServiceWorker);
    };
  }, [isProduction]);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return {
    isInstallable: deferredPrompt !== null,
    isInstalled,
    isOnline,
    installApp,
  };
};
