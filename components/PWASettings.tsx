"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { usePWA } from "../hooks/usePWA";
import packageJson from "../package.json";
import {
  FiMenu,
  FiDownloadCloud,
  FiX,
} from "react-icons/fi";
import { FaWhatsapp } from "react-icons/fa";
import ShareButton from "./ShareButton";
import {
  SUPPORT_WHATSAPP_NUMBER,
  buildSupportWhatsAppUrl,
} from "../lib/supportInfo";

type InstallHelp = "ios" | "other" | null;

export default function PWASettings() {
  const [isOpen, setIsOpen] = useState(false);
  const [installHelp, setInstallHelp] = useState<InstallHelp>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const {
    isInstalled,
    isInstallable,
    installApp,
  } = usePWA();

  const handleInstallClick = () => {
    if (isInstallable) {
      void installApp();
      return;
    }
    const isIOS =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setInstallHelp((current) => (current ? null : isIOS ? "ios" : "other"));
  };

  const handleSupportClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.currentTarget.href = buildSupportWhatsAppUrl({ isInstalled });
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={menuRef} className="relative text-right">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="תפריט הגדרות"
      >
        <FiMenu className="h-5 w-5" />
      </button>

      {isOpen && (
        <div className="absolute left-0 z-50 mt-4 min-w-[18rem] overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10 text-slate-900">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">הגדרות האפליקציה</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="סגור תפריט"
            >
              <FiX className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-3">
            {!isInstalled && (
              <div className="rounded-2xl border border-sky-200 bg-sky-50">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
                  aria-expanded={isInstallable ? undefined : installHelp !== null}
                >
                  <FiDownloadCloud className="h-4 w-4" />
                  התקן אפליקציה
                </button>
                {installHelp && (
                  <div className="border-t border-sky-200 px-4 py-3 text-xs leading-relaxed text-slate-700">
                    {installHelp === "ios" ? (
                      <ol className="list-decimal space-y-1 pr-4">
                        <li>פתחו את האתר בדפדפן Safari</li>
                        <li>לחצו על כפתור השיתוף (ריבוע עם חץ למעלה)</li>
                        <li>בחרו &quot;הוספה למסך הבית&quot;</li>
                      </ol>
                    ) : (
                      <ol className="list-decimal space-y-1 pr-4">
                        <li>פתחו את תפריט הדפדפן (שלוש הנקודות)</li>
                        <li>
                          בחרו &quot;התקן אפליקציה&quot; או &quot;הוספה למסך
                          הבית&quot;
                        </li>
                      </ol>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                פעולות מהירות
              </p>
              <div className="space-y-2">
                <ShareButton className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50" />
                <a
                  href={`https://wa.me/${SUPPORT_WHATSAPP_NUMBER}`}
                  onClick={handleSupportClick}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100"
                >
                  <FaWhatsapp className="h-4 w-4" />
                  פנייה למפתח / תמיכה
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-3 text-sm">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                מידע על האפליקציה
              </p>
              <p className="font-semibold text-slate-800">רדיו רקע אמהרית</p>
              <p className="mt-1 text-xs text-slate-600">
                האזנה לשידור החי של רדיו רקע באמהרית ולתוכניות המוקלטות
              </p>
              <dl className="mt-2 space-y-1 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <dt>גרסה</dt>
                  <dd className="font-semibold text-slate-800">
                    v{packageJson.version}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>סטטוס התקנה</dt>
                  <dd className="font-semibold text-slate-800">
                    {isInstalled ? "מותקן" : "לא מותקן"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
