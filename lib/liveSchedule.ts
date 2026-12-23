export interface BroadcastWindow {
  start: string;
  end: string;
}

export interface LiveScheduleSettings {
  autoPlayEnabled: boolean;
  windows: BroadcastWindow[];
}

export const LIVE_SCHEDULE_STORAGE_KEY = "radio-reka.live-schedule.v1";

export const DEFAULT_LIVE_SCHEDULE_SETTINGS: LiveScheduleSettings = {
  autoPlayEnabled: false,
  windows: [
    { start: "06:00", end: "07:00" },
    { start: "13:00", end: "14:00" },
    { start: "19:00", end: "20:00" },
  ],
};

const israelTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jerusalem",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const AUTOPLAY_LEAD_SECONDS = 30;
const AUTOPLAY_STOP_GRACE_SECONDS = 60;
const SECONDS_PER_DAY = 24 * 60 * 60;

const timeToMinutes = (time: string) => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

export const isValidLiveScheduleSettings = (
  value: unknown,
): value is LiveScheduleSettings => {
  if (!value || typeof value !== "object") return false;
  const settings = value as {
    autoPlayEnabled?: unknown;
    windows?: unknown;
  };
  if (typeof settings.autoPlayEnabled !== "boolean") return false;
  if (!Array.isArray(settings.windows) || settings.windows.length !== 3) {
    return false;
  }

  const parsedWindows: { startMinutes: number; endMinutes: number }[] = [];
  for (const window of settings.windows as unknown[]) {
    if (!window || typeof window !== "object") return false;
    const { start, end } = window as {
      start?: unknown;
      end?: unknown;
    };
    if (typeof start !== "string" || typeof end !== "string") return false;
    const startMinutes = timeToMinutes(start);
    const endMinutes = timeToMinutes(end);
    if (startMinutes === null || endMinutes === null || startMinutes >= endMinutes) {
      return false;
    }
    parsedWindows.push({ startMinutes, endMinutes });
  }
  const sortedWindows = parsedWindows.sort(
    (a, b) => a.startMinutes - b.startMinutes,
  );
  return sortedWindows.every(
    (window, index) =>
      index === 0 || sortedWindows[index - 1].endMinutes <= window.startMinutes,
  );
};

export const parseLiveScheduleSettings = (
  serialized: string,
): LiveScheduleSettings | null => {
  try {
    const parsed: unknown = JSON.parse(serialized);
    return isValidLiveScheduleSettings(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const isWithinBroadcastPlaybackWindow = (
  date: Date,
  windows: BroadcastWindow[],
) => {
  const timeParts = israelTimeFormatter.formatToParts(date);
  const hour = Number(timeParts.find((part) => part.type === "hour")?.value);
  const minute = Number(timeParts.find((part) => part.type === "minute")?.value);
  const second = Number(timeParts.find((part) => part.type === "second")?.value);
  const currentSeconds = hour * 60 * 60 + minute * 60 + second;

  return windows.some((window) => {
    const startMinutes = timeToMinutes(window.start);
    const endMinutes = timeToMinutes(window.end);
    if (startMinutes === null || endMinutes === null) return false;

    const startSeconds = startMinutes * 60;
    const endSeconds = endMinutes * 60;
    const playbackStart = startSeconds - AUTOPLAY_LEAD_SECONDS;
    const playbackDuration =
      endSeconds +
      AUTOPLAY_STOP_GRACE_SECONDS -
      playbackStart;

    if (playbackDuration >= SECONDS_PER_DAY) return true;

    const normalizedStart =
      (playbackStart + SECONDS_PER_DAY) % SECONDS_PER_DAY;
    const elapsedSinceStart =
      (currentSeconds - normalizedStart + SECONDS_PER_DAY) % SECONDS_PER_DAY;
    return elapsedSinceStart < playbackDuration;
  });
};
