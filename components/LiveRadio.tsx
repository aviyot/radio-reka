"use client";

import { useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { FiClock, FiRadio, FiRotateCcw } from "react-icons/fi";
import {
  DEFAULT_LIVE_SCHEDULE_SETTINGS,
  isValidLiveScheduleSettings,
  type LiveScheduleSettings,
} from "../lib/liveSchedule";
import PlayingIndicator from "./PlayingIndicator";

const BROADCAST_PERIOD_NAMES = ["בוקר", "צהריים", "ערב"] as const;

interface LiveRadioProps {
  radioUrl: string;
  isActive?: boolean;
  shouldAutoPlay?: boolean;
  liveSchedule: LiveScheduleSettings;
  onLiveScheduleChange: Dispatch<SetStateAction<LiveScheduleSettings>>;
  liveScheduleError: string | null;
  onPlay?: () => void;
  onStop?: () => void;
}

export default function LiveRadio({
  radioUrl,
  isActive = false,
  shouldAutoPlay = false,
  liveSchedule,
  onLiveScheduleChange,
  liveScheduleError,
  onPlay,
  onStop,
}: LiveRadioProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startedByScheduleRef = useRef(false);
  const [autoplayError, setAutoplayError] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [isScheduleSettingsOpen, setIsScheduleSettingsOpen] = useState(false);

  const showAutoplayError = autoplayError && shouldAutoPlay;
  const validationError =
    liveScheduleError ??
    (!isValidLiveScheduleSettings(liveSchedule)
      ? "יש להגדיר שלושה טווחי שעות תקינים שאינם חופפים."
      : null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!isActive && audio && !audio.paused) {
      audio.pause();
    }
  }, [isActive]);

  useEffect(() => {
    const audio = audioRef.current;
    if (shouldAutoPlay && audio) {
      startedByScheduleRef.current = true;
      if (audio.paused) {
        if (audio.readyState > 0 && typeof audio.load === "function") {
          audio.load();
        }
        void audio.play().catch(() => {
          startedByScheduleRef.current = false;
          setAutoplayError(true);
        });
      }
    } else if (!shouldAutoPlay && startedByScheduleRef.current && audio) {
      startedByScheduleRef.current = false;
      audio.pause();
    }
  }, [shouldAutoPlay]);

  const handlePlay = () => {
    setAutoplayError(false);
    setStreamError(false);
    if (shouldAutoPlay) startedByScheduleRef.current = true;
    onPlay?.();
  };

  const handleStop = () => {
    startedByScheduleRef.current = false;
    onStop?.();
  };

  const handleError = () => {
    startedByScheduleRef.current = false;
    setStreamError(true);
    onStop?.();
  };

  const handleReconnect = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setStreamError(false);
    setAutoplayError(false);
    audio.load();
    void audio.play().catch(() => {
      setStreamError(true);
    });
  };

  const handleResetSchedule = () => {
    onLiveScheduleChange((current) => ({
      ...current,
      windows: DEFAULT_LIVE_SCHEDULE_SETTINGS.windows.map((window) => ({
        ...window,
      })),
    }));
  };

  return (
    <section className="rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200 overflow-hidden">
      <div className="relative px-6 py-5 border-b border-slate-200">
        {isActive && <PlayingIndicator />}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="flex items-center gap-2 text-sky-600">
              <FiRadio className="h-7 w-7 text-sky-600" />
              <div className="text-lg font-bold">שידור חי</div>
            </div>
            <div
              className="flex flex-wrap items-center gap-1 text-sm text-slate-600"
              dir="ltr"
              role="group"
              aria-label="שעות השידור"
            >
              {liveSchedule.windows.map((window, index) => (
                <span key={index}>
                  {index > 0 && <span aria-hidden="true"> | </span>}
                  {window.start}–{window.end}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
              <span>הפעלה אוטומטית</span>
              <input
                type="checkbox"
                role="switch"
                checked={liveSchedule.autoPlayEnabled}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  onLiveScheduleChange((current) => ({
                    ...current,
                    autoPlayEnabled: checked,
                  }));
                }}
                aria-label="הפעל ניסיון ניגון אוטומטי לפי לוח הזמנים"
                className="h-5 w-5 accent-sky-600"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setIsScheduleSettingsOpen((isOpen) => !isOpen)
              }
              aria-expanded={isScheduleSettingsOpen}
              aria-controls="live-schedule-settings"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:bg-sky-50"
            >
              <FiClock className="h-4 w-4" />
              <span>שעות</span>
            </button>
          </div>
        </div>
        {isScheduleSettingsOpen && (
          <div
            id="live-schedule-settings"
            className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs text-slate-600">
                התאימו את חלונות ההפעלה לפי שעון ישראל.
              </p>
              <button
                type="button"
                onClick={handleResetSchedule}
                className="inline-flex flex-none items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-sky-500 hover:bg-sky-50"
              >
                <FiRotateCcw className="h-3.5 w-3.5" />
                <span>איפוס לברירת מחדל</span>
              </button>
            </div>
            <div className="space-y-2">
              {liveSchedule.windows.map((window, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-3 rounded-xl bg-white px-3 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:items-center"
                >
                  <span className="text-xs font-semibold text-slate-700">
                    {BROADCAST_PERIOD_NAMES[index]}
                  </span>
                  <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2">
                    <label className="flex min-w-0 flex-col gap-1 text-xs text-slate-600">
                      <span>התחלה</span>
                      <input
                        type="time"
                        value={window.start}
                        onChange={(event) => {
                          const start = event.currentTarget.value;
                          onLiveScheduleChange((current) => ({
                            ...current,
                            windows: current.windows.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, start }
                                : item,
                            ),
                          }));
                        }}
                        aria-label={`שעת התחלה, ${BROADCAST_PERIOD_NAMES[index]}`}
                        className="h-10 w-full min-w-28 max-w-36 rounded-lg border border-slate-300 px-2 text-left text-sm"
                        dir="ltr"
                      />
                    </label>
                    <label className="flex min-w-0 flex-col gap-1 text-xs text-slate-600">
                      <span>סיום</span>
                      <input
                        type="time"
                        value={window.end}
                        onChange={(event) => {
                          const end = event.currentTarget.value;
                          onLiveScheduleChange((current) => ({
                            ...current,
                            windows: current.windows.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, end }
                                : item,
                            ),
                          }));
                        }}
                        aria-label={`שעת סיום, ${BROADCAST_PERIOD_NAMES[index]}`}
                        className="h-10 w-full min-w-28 max-w-36 rounded-lg border border-slate-300 px-2 text-left text-sm"
                        dir="ltr"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
            {validationError && (
              <p className="mt-2 text-xs text-rose-700" role="alert">
                {validationError}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="bg-slate-50 p-6">
        {showAutoplayError && (
          <p className="mb-3 text-sm text-amber-800" role="status">
            הדפדפן חסם הפעלה אוטומטית. לחצו על ניגון כדי להתחיל להאזין.
          </p>
        )}
        {streamError && (
          <div
            className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
            role="alert"
          >
            <span>אירעה תקלה בחיבור לשידור החי.</span>
            <button
              type="button"
              onClick={handleReconnect}
              className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              נסה להתחבר מחדש
            </button>
          </div>
        )}
        <audio
          ref={audioRef}
          className="w-full min-h-12"
          controls
          src={radioUrl}
          preload="none"
          onPlay={handlePlay}
          onPause={handleStop}
          onEnded={handleStop}
          onError={handleError}
        >
          הדפדפן שלך לא תומך בנגן השמע
        </audio>
      </div>
    </section>
  );
}
