"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  FiCalendar,
  FiClock,
  FiSun,
  FiCoffee,
  FiMoon,
  FiRefreshCw,
  FiX,
} from "react-icons/fi";
import PlayingIndicator from "./PlayingIndicator";
import { setSelectedShowInfo } from "../lib/supportInfo";
import {
  SHOW_IDS,
  formatHebrewDisplayDate,
  formatOmnyDate,
  getAdjustedShowDate,
  getIsraelDateString,
  getShowName,
  type ShowId,
} from "../lib/shows";

interface RecordedShowsProps {
  initialDate?: string;
  initialShow?: string;
  isActive?: boolean;
  shouldStop?: boolean;
  onPlay?: () => void;
  onStop?: () => void;
}

const OMNY_ORIGIN = "https://omny.fm";
const PLAYER_JS = { context: "player.js", version: "0.0.11" };

const showIcons: Record<ShowId, React.ReactNode> = {
  amharit: <FiSun className="h-4 w-4" />,
  "kan-amhari-noon": <FiCoffee className="h-4 w-4" />,
  "evenign-news-amharit": <FiMoon className="h-4 w-4" />,
};

export default function RecordedShows({
  initialDate,
  initialShow = "amharit",
  isActive = false,
  shouldStop = false,
  onPlay,
  onStop,
}: RecordedShowsProps) {
  const [userSelection, setUserSelection] = useState<{
    date: string;
    show: string;
  } | null>(null);
  const [dialogDate, setDialogDate] = useState("");
  const [loadingIframeKey, setLoadingIframeKey] = useState<string | null>(null);
  const [isShowDialogOpen, setIsShowDialogOpen] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const playerReadyRef = useRef(false);
  const isPlayingRef = useRef(false);
  const callbacksRef = useRef({ onPlay, onStop });

  useEffect(() => {
    callbacksRef.current = { onPlay, onStop };
  }, [onPlay, onStop]);

  const todayDate = getIsraelDateString();
  const yesterdayDate = getIsraelDateString(1);
  const selectedDate = userSelection?.date ?? (initialDate || todayDate);
  const selectedShow = userSelection?.show ?? initialShow;

  const adjustedDate = getAdjustedShowDate(selectedDate, selectedShow);
  const selectedShowLabel = getShowName(selectedShow);
  const selectedDateLabel = formatHebrewDisplayDate(adjustedDate);
  const iframeUrl = `https://omny.fm/shows/${selectedShow}/${formatOmnyDate(adjustedDate)}/embed`;
  const iframeKey = `${selectedShow}-${selectedDate}-${reloadCount}`;
  const isLoading = loadingIframeKey === iframeKey;

  const openSelectionDialog = () => {
    setDialogDate(selectedDate);
    setIsShowDialogOpen(true);
  };

  const applyDialogSelection = (show: string) => {
    if (!dialogDate) {
      setIsShowDialogOpen(false);
      return;
    }

    const hasChanges = dialogDate !== selectedDate || show !== selectedShow;

    if (hasChanges) {
      setUserSelection({ date: dialogDate, show });
      setLoadingIframeKey(`${show}-${dialogDate}-${reloadCount}`);
    }

    setIsShowDialogOpen(false);
  };

  const quickDates = [
    { label: "היום", value: todayDate },
    { label: "אתמול", value: yesterdayDate },
  ];

  const closeDialog = () => setIsShowDialogOpen(false);

  useEffect(() => {
    setSelectedShowInfo({ show: selectedShowLabel, date: selectedDateLabel });
  }, [selectedShowLabel, selectedDateLabel]);

  useEffect(() => {
    if (!isShowDialogOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsShowDialogOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isShowDialogOpen]);

  const postToPlayer = useCallback((message: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ ...PLAYER_JS, ...message }),
      OMNY_ORIGIN,
    );
  }, []);

  // A new iframe means a fresh, stopped player.
  useEffect(() => {
    playerReadyRef.current = false;
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      callbacksRef.current.onStop?.();
    }
  }, [iframeKey]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== OMNY_ORIGIN ||
        event.source !== iframeRef.current?.contentWindow
      ) {
        return;
      }
      let data: { context?: string; event?: string };
      try {
        data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      if (data?.context !== PLAYER_JS.context) return;

      if (data.event === "ready") {
        playerReadyRef.current = true;
        ["play", "pause", "ended"].forEach((name, index) =>
          postToPlayer({
            method: "addEventListener",
            value: name,
            listener: `radio-reka-${name}-${index}`,
          }),
        );
      } else if (data.event === "play") {
        isPlayingRef.current = true;
        callbacksRef.current.onPlay?.();
      } else if (data.event === "pause" || data.event === "ended") {
        isPlayingRef.current = false;
        callbacksRef.current.onStop?.();
      }
    };

    // Fallback when the embed does not speak player.js: focus moving into the
    // iframe means the user interacted with the player (most likely pressed play).
    const handleBlur = () => {
      setTimeout(() => {
        if (
          !playerReadyRef.current &&
          iframeRef.current &&
          document.activeElement === iframeRef.current
        ) {
          isPlayingRef.current = true;
          callbacksRef.current.onPlay?.();
        }
      }, 0);
    };

    window.addEventListener("message", handleMessage);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("blur", handleBlur);
    };
  }, [postToPlayer]);

  useEffect(() => {
    if (!shouldStop || !isPlayingRef.current) return;
    if (!playerReadyRef.current) {
      isPlayingRef.current = false;
      setReloadCount((count) => count + 1);
      return;
    }
    postToPlayer({ method: "pause" });
    const fallback = setTimeout(() => {
      if (isPlayingRef.current) {
        isPlayingRef.current = false;
        setReloadCount((count) => count + 1);
      }
    }, 1500);
    return () => clearTimeout(fallback);
  }, [shouldStop, postToPlayer]);

  useEffect(() => {
    if (!loadingIframeKey) return;
    const timer = setTimeout(() => setLoadingIframeKey(null), 1500);
    return () => clearTimeout(timer);
  }, [loadingIframeKey]);

  return (
    <section className="rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200 overflow-hidden">
      <div className="relative px-6 py-5 border-b border-slate-200">
        {isActive && <PlayingIndicator />}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <FiCalendar className="h-5 w-5 text-slate-500" />
            <div className="flex items-center gap-2">
              <div className="font-bold">תוכניות מוקלטות</div>
              <div className="text-sm text-slate-500">{selectedDateLabel}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative bg-slate-50">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-[1.75rem] bg-white/90 p-6 text-slate-700">
            <FiRefreshCw className="h-7 w-7 text-sky-600" />
            <div className="text-base font-semibold">
              טוען תוכנית {selectedShowLabel}
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <FiClock className="h-4 w-4" />
              <span>{selectedDateLabel}</span>
            </div>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={iframeKey}
          className="w-full h-44 border-0 bg-white"
          src={iframeUrl}
          title={`תוכנית מוקלטת - ${selectedShowLabel}`}
          loading="eager"
          onLoad={() => {
            setLoadingIframeKey(null);
          }}
          onError={() => {
            setLoadingIframeKey(null);
          }}
          allow="autoplay; encrypted-media"
        />
      </div>

      <div className="border-t border-slate-200 bg-white px-6 py-4">
        <div className="flex justify-start flex-wrap gap-1">
          <button
            type="button"
            className="flex items-center justify-around gap-2 rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-sky-500 hover:bg-sky-50"
            onClick={openSelectionDialog}
            title="בחר תוכנית ותאריך"
            disabled={isLoading}
          >
            {showIcons[selectedShow as ShowId]}
            <span>
              {selectedShowLabel} • {selectedDateLabel}
            </span>
          </button>
        </div>
      </div>

      {isShowDialogOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDialog();
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl ring-1 ring-slate-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recorded-dialog-title"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="text-right">
                <div
                  id="recorded-dialog-title"
                  className="text-lg font-bold text-slate-900"
                >
                  בחירת תוכנית ותאריך
                </div>
                <div className="text-sm text-slate-500">
                  נבחר כרגע: {selectedShowLabel} • {selectedDateLabel}
                </div>
              </div>
              <button
                type="button"
                className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
                onClick={closeDialog}
                aria-label="סגירה"
              >
                <FiX className="h-6 w-6" />
              </button>
            </div>

            <div className="mb-4">
              <label
                htmlFor="recorded-date-picker"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                תאריך
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="recorded-date-picker"
                  type="date"
                  max={todayDate}
                  className="min-w-0 flex-1 rounded-2xl border border-slate-300 bg-white py-2 px-3 text-slate-700 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                  style={{ direction: "ltr", textAlign: "left" }}
                  value={dialogDate}
                  onChange={(e) => setDialogDate(e.target.value)}
                  title="בחר תאריך"
                />
                {quickDates.map(({ label, value }) => (
                  <button
                    key={label}
                    type="button"
                    className={`flex-none rounded-2xl border px-3 py-2 text-sm font-semibold transition ${
                      dialogDate === value
                        ? "border-sky-600 bg-sky-50 text-sky-700"
                        : "border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:bg-sky-50"
                    }`}
                    onClick={() => setDialogDate(value)}
                    aria-pressed={dialogDate === value}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {SHOW_IDS.map((show) => {
                const isSelected = selectedShow === show;
                return (
                  <button
                    key={show}
                    type="button"
                    className={`w-full flex items-center justify-between rounded-2xl border px-3 py-3 text-sm font-semibold transition ${
                      isSelected
                        ? "border-sky-600 bg-sky-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:bg-sky-50"
                    }`}
                    onClick={() => applyDialogSelection(show)}
                    title={getShowName(show)}
                    disabled={isLoading}
                  >
                    <span className="flex items-center gap-2">
                      {showIcons[show]}
                      {getShowName(show)}
                    </span>
                    {isSelected && <span>✓</span>}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                className="rounded-xl border border-sky-600 bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700"
                onClick={() => applyDialogSelection(selectedShow)}
              >
                החל
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
