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
  const [latestShowTime, setLatestShowTime] = useState<string>("amharit");
  const [latestShowDate, setLatestShowDate] = useState<string>("");
  const [activePlayer, setActivePlayer] = useState<ActivePlayer>(null);
  const [isScheduledTime, setIsScheduledTime] = useState(false);

  // פונקציה לקבלת זמן השידור האחרון שהסתיים
  const getLatestCompletedShow = useCallback(() => {
    const now = new Date();
    const israelTime = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }),
    );
    const hour = israelTime.getHours();

    console.log(`השעה הנוכחית בישראל: ${hour}:${israelTime.getMinutes()}`);

    if (hour >= 20 || hour < 6) {
      // אחרי 20:00 או לפני 06:00 - השידור האחרון שהסתיים היה 19-20 (ערב)
      console.log("טוען שידור ערב");
      return "evenign-news-amharit";
    } else if (hour >= 14 && hour < 19) {
      // בין 14:00-19:00 - השידור האחרון שהסתיים היה 13-14 (צהריים)
      console.log("טוען שידור צהריים");
      return "kan-amhari-noon";
    } else if (hour >= 7 && hour < 13) {
      // בין 07:00-13:00 - השידור האחרון שהסתיים היה 06-07 (בוקר)
      console.log("טוען שידור בוקר");
      return "amharit";
    }

    console.log("ברירת מחדל - שידור ערב");
    return "evenign-news-amharit"; // ברירת מחדל - השידור של אתמול ערב
  }, []);

  useEffect(() => {
    const updateScheduledTime = () => {
      setIsScheduledTime(
        isWithinBroadcastPlaybackWindow(new Date(), liveSchedule.windows),
      );
    };

    updateScheduledTime();
    const interval = window.setInterval(updateScheduledTime, 5_000);
    window.addEventListener("focus", updateScheduledTime);
    document.addEventListener("visibilitychange", updateScheduledTime);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", updateScheduledTime);
      document.removeEventListener("visibilitychange", updateScheduledTime);
    };
  }, [liveSchedule.windows]);

  // פונקציה לקבלת תאריך השידור האחרון
  const getLatestShowDate = useCallback(() => {
    const now = new Date();
    const israelTime = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Jerusalem" }),
    );
    const hour = israelTime.getHours();

    // אם עכשיו לפני 06:00 או בין 06:00-07:00 בבוקר (בזמן שידור הבוקר)
    // השידור האחרון שהסתיים היה אתמול בערב
    if (hour < 7) {
      const yesterday = new Date(israelTime.getTime() - 24 * 60 * 60 * 1000);
      const year = yesterday.getFullYear();
      const month = String(yesterday.getMonth() + 1).padStart(2, "0");
      const day = String(yesterday.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    // אחרת, השידור האחרון היה היום
    const year = israelTime.getFullYear();
    const month = String(israelTime.getMonth() + 1).padStart(2, "0");
    const day = String(israelTime.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  // עדכון השידור האחרון כשמסתיים שידור חי
  useEffect(() => {
    const updateLatestShow = () => {
      // תמיד עדכן לשידור האחרון, גם בזמן שידור חי
      const newLatestShow = getLatestCompletedShow();
      const newLatestDate = getLatestShowDate();

      setLatestShowTime(newLatestShow);
      setLatestShowDate(newLatestDate);

      console.log(
        `טוען את השידור האחרון: ${newLatestShow} מתאריך ${newLatestDate}`,
      );
    };

    // עדכון מיידי
    updateLatestShow();

    // בדיקה כל דקה
    const interval = setInterval(updateLatestShow, 60000);

    return () => clearInterval(interval);
  }, [getLatestCompletedShow, getLatestShowDate]);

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
