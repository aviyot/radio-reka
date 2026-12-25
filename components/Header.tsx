import PWASettings from "./PWASettings";

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-4 px-5 py-4 text-white shadow-lg bg-linear-to-r from-emerald-500 via-orange-500 to-red-500">
      <div className="flex-1 min-w-0 flex">
        <div className="min-w-0 text-center">
          <h1 className="text-xl font-extrabold tracking-tight">
            רדיו רקע אמהרית
          </h1>
          <div className="text-sm opacity-90">שידור חי ותוכניות מוקלטות</div>
        </div>
      </div>

      <div className="flex flex-none items-center justify-end">
        <PWASettings />
      </div>
    </header>
  );
}
