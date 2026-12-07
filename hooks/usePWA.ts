"use client";

import { useEffect, useMemo, useState } from "react";
import packageJson from "../package.json";

interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
}

export const usePWA = () => {
  const [pwaState, setPwaState] = useState<PWAState>({
    isInstallable: false,
    isInstalled: false,
    isOnline: true,
  });

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const isProduction = useMemo(() => process.env.NODE_ENV === "production", []);

  useEffect(() => {
    // Check if app is installed
    const isStandalone = window.matchMedia(
      "(display-mode: standalone)",
    ).matches;
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isInStandaloneMode = (window.navigator as any).standalone === true;

    setPwaState((prev) => ({
      ...prev,
      isInstalled: isStandalone || (isIOS && isInStandaloneMode),
    }));

    const registerServiceWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          `/sw.js?v=${packageJson.version}`,
        );
        console.log("SW registered: ", registration);
      } catch (registrationError) {
        console.log("SW registration failed: ", registrationError);
      }
    };

    const unregisterServiceWorkers = async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map((registration) => registration.unregister()),
      );
      console.log("Unregistered existing service workers.");
    };

    if ("serviceWorker" in navigator) {
      if (isProduction) {
        if (document.readyState === "complete") {
          void registerServiceWorker();
        } else {
          window.addEventListener("load", registerServiceWorker);
        }
      } else {
        void unregisterServiceWorkers();
      }
    }

    return () => {
      window.removeEventListener("load", registerServiceWorker);
    };
  }, [isProduction]);

  useEffect(() => {
    // Handle install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setPwaState((prev) => ({ ...prev, isInstallable: true }));
    };

    // Handle app installed
    const handleAppInstalled = () => {
      console.log("PWA was installed");
      setPwaState((prev) => ({
        ...prev,
        isInstalled: true,
        isInstallable: false,
      }));
      setDeferredPrompt(null);
    };

    // Handle online/offline status
    const handleOnline = () =>
      setPwaState((prev) => ({ ...prev, isOnline: true }));
    const handleOffline = () =>
      setPwaState((prev) => ({ ...prev, isOnline: false }));

    // Add event listeners
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Cleanup
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const installApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === "accepted") {
        console.log("User accepted the install prompt");
      }
      setDeferredPrompt(null);
      setPwaState((prev) => ({ ...prev, isInstallable: false }));
    }
  };

  // Request notification permission (disabled for now)
  const requestNotificationPermission = async () => {
    // Push notifications are disabled
    console.log("Push notifications are currently disabled");
    return false;
  };

  // Subscribe to push notifications (disabled for now)
  const subscribeToPush = async () => {
    // Push notifications are disabled
    console.log("Push notifications are currently disabled");
    return null;
  };

  // Share content
  const shareContent = async (title: string, text: string, url: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text,
          url,
        });
      } catch (error) {
        console.error("Error sharing content:", error);
      }
    } else {
      // Fallback to clipboard
      if (navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(url);
          alert("הקישור הועתק ללוח");
        } catch (error) {
          console.error("Error copying to clipboard:", error);
        }
      }
    }
  };

  // Get app info
  const getAppInfo = async () => {
    return { version: packageJson.version };
  };

  return {
    ...pwaState,
    installApp,
    requestNotificationPermission,
    subscribeToPush,
    shareContent,
    getAppInfo,
  };
};
