# Radio Reka Amharic - Next.js 16

A Next.js 16 application for Israeli Radio Reka Amharic station streaming and show archives.

## Features

- Live radio streaming with optional scheduled autoplay (Israel time)
- Show archives with date and broadcast-window selection (Omny.fm)
- Hebrew right-to-left (RTL) interface
- Installable Progressive Web App (PWA) with offline shell caching
- Responsive design
- Google Analytics (production only) and Vercel Analytics integration

## Getting Started

### Prerequisites

Make sure you have Node.js 20.9+ installed on your system.

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   pnpm install
   ```

Vercel currently selects pnpm 9 for this project. Keep `packages: ["."]` in
`pnpm-workspace.yaml` so that pnpm 9 recognizes the single-project workspace.

### Available Scripts

- `pnpm dev` — Run the development server at [http://localhost:3000](http://localhost:3000)
- `pnpm build` — Build the application for production
- `pnpm start` — Start the production server
- `pnpm lint` — Run ESLint
- `pnpm typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `pnpm test` — Run unit tests (`node --test tests/*.test.cjs`)

## Project Structure

```
/app
  layout.tsx          # Root layout with Heebo font, metadata, and analytics
  page.tsx            # Main page component
  not-found.tsx       # 404 page
  globals.css         # Global styles (Tailwind CSS v4)
/components
  Header.tsx          # Top header bar and settings menu trigger
  SmartRadio.tsx      # Coordinates live and recorded playback
  LiveRadio.tsx       # Live audio stream and schedule controls
  RecordedShows.tsx   # Omny.fm archive player and show/date dialog
  PWASettings.tsx     # App settings menu (install, share, support, version)
  ShareButton.tsx     # Share / copy link button with inline feedback
  PlayingIndicator.tsx# Active playback equalizer indicator
/hooks
  useLiveSchedule.ts  # localStorage-backed live schedule store
  usePWA.ts           # Service worker registration and install prompt state
/lib
  liveSchedule.ts     # Schedule validation and playback window helpers
  shows.ts            # Timezone-safe Israel broadcast date/show helpers
  share.ts            # Web Share API / clipboard helper
  supportInfo.ts      # WhatsApp support message builder
/public
  sw.js               # Service worker
  manifest.json       # Web app manifest
  favicon.ico
  /img/icons          # App icons
/tests                # Node built-in test runner unit tests
```

## Radio Features

- **Live Stream**: Direct connection to `KAN_REKA.mp3` stream with error/reconnect handling
- **Scheduled Live Playback**: Optional browser-local autoplay for three editable
  Israel-time windows (`06:00–07:00`, `13:00–14:00`, `19:00–20:00`); disabled by
  default, with playback starting 30 seconds before and stopping one minute
  after each window. Browsers may block autoplay, in which case playback can be
  started manually.
- **Show Archives**: Integration with Omny.fm for recorded show playback
- **Time-based Selection**: Automatic selection of the latest completed broadcast in Israel time
- **Archive Dialog**: Clicking Morning, Noon, or Evening applies the chosen show and the date in the dialog immediately. Date-only changes wait for Apply.
- **Hebrew Interface**: Right-to-left layout support

## Shows Schedule (Israel Time)

- **בוקר (Morning)**: 06:00–07:00
- **צהריים (Noon)**: 13:00–14:00
- **ערב (Evening)**: 19:00–20:00
