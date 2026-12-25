"use client";

import { useState, useEffect, useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import LiveRadio from "./LiveRadio";
import RecordedShows from "./RecordedShows";
import {
  isValidLiveScheduleSettings,
  isWithinBroadcastPlaybackWindow,
  type LiveScheduleSettings,
} from "../lib/liveSchedule";
import { getLatestCompletedShow, getLatestShowDate } from "../lib/shows";

type ActivePlayer = "live" | "recorded" | null;

interface SmartRadioProps {
  radioUrl: string;
  liveSchedule: LiveScheduleSettings;
  onLiveScheduleChange: Dispatch<SetStateAction<LiveScheduleSettings>>;
  liveScheduleError: string | null;
}

export default function SmartRadio({
  radioUrl,
  liveSchedule,
  onLiveScheduleChange,
  liveScheduleError,
}: SmartRadioProps) {
  const [latestShowTime, setLatestShowTime] = useState<string>(() =>
    getLatestCompletedShow(),
  );
  const [latestShowDate, setLatestShowDate] = useState<string>(() =>
    getLatestShowDate(),
  );
  const [activePlayer, setActivePlayer] = useState<ActivePlayer>(null);
  const [isScheduledTime, setIsScheduledTime] = useState(false);

  useEffect(() => {
    const updateScheduledTime = () => {
      setIsScheduledTime(
        isWithinBroadcastPlaybackWindow(new Date(), liveSchedule.windows),
      );
    };

    const initialTimer = window.setTimeout(updateScheduledTime, 0);
    const interval = window.setInterval(updateScheduledTime, 5_000);
    window.addEventListener("focus", updateScheduledTime);
    document.addEventListener("visibilitychange", updateScheduledTime);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      window.removeEventListener("focus", updateScheduledTime);
      document.removeEventListener("visibilitychange", updateScheduledTime);
    };
  }, [liveSchedule.windows]);

  useEffect(() => {
    const updateLatestShow = () => {
      const now = new Date();
      setLatestShowTime(getLatestCompletedShow(now));
      setLatestShowDate(getLatestShowDate(now));
    };

    const interval = window.setInterval(updateLatestShow, 60_000);
    window.addEventListener("focus", updateLatestShow);
    document.addEventListener("visibilitychange", updateLatestShow);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateLatestShow);
      document.removeEventListener("visibilitychange", updateLatestShow);
    };
  }, []);

  const clearActivePlayer = useCallback(
    (player: ActivePlayer) =>
      setActivePlayer((current) => (current === player ? null : current)),
    [],
  );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4">
      <LiveRadio
        radioUrl={radioUrl}
        isActive={activePlayer === "live"}
        shouldAutoPlay={
          isValidLiveScheduleSettings(liveSchedule) &&
          liveSchedule.autoPlayEnabled &&
          isScheduledTime
        }
        liveSchedule={liveSchedule}
        onLiveScheduleChange={onLiveScheduleChange}
        liveScheduleError={liveScheduleError}
        onPlay={() => setActivePlayer("live")}
        onStop={() => clearActivePlayer("live")}
      />
      <RecordedShows
        initialDate={latestShowDate}
        initialShow={latestShowTime}
        isActive={activePlayer === "recorded"}
        shouldStop={activePlayer === "live"}
        onPlay={() => setActivePlayer("recorded")}
        onStop={() => clearActivePlayer("recorded")}
      />
    </div>
  );
}
