import packageJson from "../package.json";

export const SUPPORT_WHATSAPP_NUMBER = "972503882252";

export interface SelectedShowInfo {
  show: string;
  date: string;
}

// Updated by RecordedShows so the support message can include the current selection.
let selectedShowInfo: SelectedShowInfo | null = null;

export const setSelectedShowInfo = (info: SelectedShowInfo) => {
  selectedShowInfo = info;
};

export const detectOS = (ua: string) => {
  const android = ua.match(/Android ([\d.]+)/);
  if (android) return `Android ${android[1]}`;
  const ios = ua.match(/(?:iPhone|iPad|iPod).* OS ([\d_]+)/);
  if (ios) return `iOS ${ios[1].replace(/_/g, ".")}`;
  if (/Windows NT 10/.test(ua)) return "Windows 10/11";
  if (/Windows/.test(ua)) return "Windows";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Linux/.test(ua)) return "Linux";
  return "לא ידוע";
};

export const detectBrowser = (ua: string) => {
  const patterns: [RegExp, string][] = [
    [/SamsungBrowser\/(\d+)/, "Samsung Internet"],
    [/Edg[A-Z]?\/(\d+)/, "Edge"],
    [/OPR\/(\d+)/, "Opera"],
    [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
    [/(?:CriOS|Chrome)\/(\d+)/, "Chrome"],
    [/Version\/(\d+).*Safari/, "Safari"],
  ];
  for (const [pattern, name] of patterns) {
    const match = ua.match(pattern);
    if (match) return `${name} ${match[1]}`;
  }
  return "לא ידוע";
};

export const buildSupportMessage = ({
  isInstalled,
}: {
  isInstalled: boolean;
}) => {
  const ua = navigator.userAgent;
  const now = new Date().toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    dateStyle: "short",
    timeStyle: "short",
  });
  const lines = [
    "שלום, אני פונה בנוגע לאפליקציית רדיו רקע אמהרית:",
    "",
    "",
    "--- פרטים טכניים ---",
    `גרסה: v${packageJson.version}`,
    `סטטוס התקנה: ${isInstalled ? "מותקן" : "לא מותקן"}`,
    `מערכת הפעלה: ${detectOS(ua)}`,
    `דפדפן: ${detectBrowser(ua)}`,
    `גודל מסך: ${window.screen.width}x${window.screen.height} (חלון ${window.innerWidth}x${window.innerHeight})`,
    `שפת הדפדפן: ${navigator.language}`,
    `תאריך ושעה: ${now}`,
  ];
  if (selectedShowInfo) {
    lines.push(
      `תוכנית נבחרת: ${selectedShowInfo.show} • ${selectedShowInfo.date}`,
    );
  }
  return lines.join("\n");
};

export const buildSupportWhatsAppUrl = (options: { isInstalled: boolean }) =>
  `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    buildSupportMessage(options),
  )}`;
