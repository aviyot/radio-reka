"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Dispatch, SetStateAction } from "react";
import {
  DEFAULT_LIVE_SCHEDULE_SETTINGS,
  isValidLiveScheduleSettings,
  LIVE_SCHEDULE_STORAGE_KEY,
  parseLiveScheduleSettings,
  type LiveScheduleSettings,
} from "../lib/liveSchedule";

interface LiveScheduleSnapshot {
  settings: LiveScheduleSettings;
  storageError: string | null;
}

const defaultSnapshot: LiveScheduleSnapshot = {
  settings: DEFAULT_LIVE_SCHEDULE_SETTINGS,
  storageError: null,
};
let snapshot = defaultSnapshot;
let hasLoaded = false;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => {
  if (typeof window === "undefined" || hasLoaded) return snapshot;
  hasLoaded = true;
  try {
    const serialized = window.localStorage.getItem(LIVE_SCHEDULE_STORAGE_KEY);
    if (serialized) {
      const savedSettings = parseLiveScheduleSettings(serialized);
      if (savedSettings) {
        snapshot = { settings: savedSettings, storageError: null };
      } else {
        snapshot = {
          settings: DEFAULT_LIVE_SCHEDULE_SETTINGS,
          storageError:
            "ההגדרות השמורות אינן תקינות; מוצגות הגדרות ברירת המחדל.",
        };
      }
    }
  } catch {
    snapshot = {
      settings: DEFAULT_LIVE_SCHEDULE_SETTINGS,
      storageError: "לא ניתן לקרוא הגדרות שמורות בדפדפן.",
    };
  }
  return snapshot;
};

const updateSnapshot = (settings: LiveScheduleSettings) => {
  if (!isValidLiveScheduleSettings(settings)) {
    snapshot = {
      settings,
      storageError: "יש להגדיר שלושה טווחי שעות תקינים שאינם חופפים.",
    };
  } else {
    try {
      window.localStorage.setItem(
        LIVE_SCHEDULE_STORAGE_KEY,
        JSON.stringify(settings),
      );
      snapshot = { settings, storageError: null };
    } catch {
      snapshot = {
        settings,
        storageError: "לא ניתן לשמור את ההגדרות בדפדפן.",
      };
    }
  }
  listeners.forEach((listener) => listener());
};

export default function useLiveSchedule() {
  const updateSettings: Dispatch<SetStateAction<LiveScheduleSettings>> =
    useCallback((update) => {
      const currentSettings = getSnapshot().settings;
      updateSnapshot(
        typeof update === "function" ? update(currentSettings) : update,
      );
    }, []);

  const currentSnapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => defaultSnapshot,
  );

  return {
    settings: currentSnapshot.settings,
    updateSettings,
    storageError: currentSnapshot.storageError,
  };
}
