"use client";

import { useEffect, useRef } from "react";
import { FiRadio } from "react-icons/fi";
import PlayingIndicator from "./PlayingIndicator";

interface LiveRadioProps {
  radioUrl: string;
  isActive?: boolean;
  onPlay?: () => void;
  onStop?: () => void;
}

export default function LiveRadio({
  radioUrl,
  isActive = false,
  onPlay,
  onStop,
}: LiveRadioProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!isActive && audio && !audio.paused) {
      audio.pause();
    }
  }, [isActive]);

  return (
    <section className="rounded-[2rem] bg-white shadow-xl ring-1 ring-slate-200 overflow-hidden">
      <div className="relative px-6 py-5 border-b border-slate-200">
        {isActive && <PlayingIndicator />}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2 text-center sm:items-start">
            <div className="flex items-center gap-2 text-sky-600">
              <FiRadio className="h-7 w-7 text-sky-600" />
              <div className="text-lg font-bold">שידור חי</div>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span> 6-7 | 13-14 | 19-20</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 p-6">
        <audio
          ref={audioRef}
          className="w-full min-h-12"
          controls
          src={radioUrl}
          preload="none"
          onPlay={onPlay}
          onPause={onStop}
          onEnded={onStop}
        >
          הדפדפן שלך לא תומך בנגן השמע
        </audio>
      </div>
    </section>
  );
}
