"use client";

import Header from "../components/Header";
import SmartRadio from "../components/SmartRadio";
import useLiveSchedule from "../hooks/useLiveSchedule";

export default function Home() {
  const { settings, updateSettings, storageError } = useLiveSchedule();
  const radioUrl =
    "https://playerservices.streamtheworld.com/api/livestream-redirect/KAN_REKA.mp3";

  return (
    <div className="min-h-screen">
      <Header />
      <SmartRadio
        radioUrl={radioUrl}
        liveSchedule={settings}
        onLiveScheduleChange={updateSettings}
        liveScheduleError={storageError}
      />
    </div>
  );
}
