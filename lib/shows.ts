export const SHOW_IDS = [
  "amharit",
  "kan-amhari-noon",
  "evenign-news-amharit",
] as const;

export type ShowId = (typeof SHOW_IDS)[number];

export const SHOW_LABELS: Record<ShowId, string> = {
  amharit: "בוקר",
  "kan-amhari-noon": "צהריים",
  "evenign-news-amharit": "ערב",
};

export const SHOW_START_HOURS: Record<ShowId, number> = {
  amharit: 6,
  "kan-amhari-noon": 13,
  "evenign-news-amharit": 19,
};

const HEBREW_WEEKDAYS = [
  "יום ראשון",
  "יום שני",
  "יום שלישי",
  "יום רביעי",
  "יום חמישי",
  "יום שישי",
  "שבת",
] as const;

const israelDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jerusalem",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseDateString = (dateStr: string) => {
  const match = DATE_PATTERN.exec(dateStr);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day, utcDate };
};

const formatDateParts = (date: Date) => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getShowName = (show: string): string => {
  return show in SHOW_LABELS ? SHOW_LABELS[show as ShowId] : show;
};

export const getIsraelTimeParts = (date = new Date()) => {
  const parts = israelDateTimeFormatter.formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
  };
};

export const getIsraelDateString = (
  offsetDays = 0,
  now = new Date(),
): string => {
  const { year, month, day } = getIsraelTimeParts(now);
  const utcDate = new Date(Date.UTC(year, month - 1, day - offsetDays));
  return formatDateParts(utcDate);
};

export const shiftDateString = (dateStr: string, deltaDays: number): string => {
  const parsed = parseDateString(dateStr);
  if (!parsed) return dateStr;

  const shifted = new Date(
    Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays),
  );
  return formatDateParts(shifted);
};

export const getLatestCompletedShow = (now = new Date()): ShowId => {
  const { hour } = getIsraelTimeParts(now);

  if (hour >= 20 || hour < 7) {
    return "evenign-news-amharit";
  }
  if (hour >= 14) {
    return "kan-amhari-noon";
  }
  return "amharit";
};

export const getLatestShowDate = (now = new Date()): string => {
  const { hour } = getIsraelTimeParts(now);
  return hour < 7 ? getIsraelDateString(1, now) : getIsraelDateString(0, now);
};

export const getAdjustedShowDate = (
  selectedDate: string,
  selectedShow: string,
  now = new Date(),
): string => {
  if (!selectedDate) return selectedDate;

  const today = getIsraelDateString(0, now);
  const { hour } = getIsraelTimeParts(now);
  const startHour =
    selectedShow in SHOW_START_HOURS
      ? SHOW_START_HOURS[selectedShow as ShowId]
      : 0;

  if (selectedDate === today && hour < startHour) {
    return shiftDateString(selectedDate, -1);
  }

  return selectedDate;
};

export const formatOmnyDate = (dateStr: string, now = new Date()): string => {
  const parsed = parseDateString(dateStr);
  if (!parsed) {
    const { year, month, day } = getIsraelTimeParts(now);
    return `${day}-${month}-${year}`;
  }

  return `${parsed.day}-${parsed.month}-${parsed.year}`;
};

export const formatHebrewDisplayDate = (dateStr: string): string => {
  if (!dateStr) return "טוען...";

  const parsed = parseDateString(dateStr);
  if (!parsed) return "תאריך לא תקין";

  const weekday = HEBREW_WEEKDAYS[parsed.utcDate.getUTCDay()];
  return `${weekday} ${parsed.day}.${parsed.month}.${parsed.year}`;
};
