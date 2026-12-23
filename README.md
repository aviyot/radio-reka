# Radio Reka Amharic - Next.js 16

A Next.js 16 application for Israeli Radio Reka Amharic station streaming and show archives.

## Features

- Live radio streaming
- Show archives with date selection
- Hebrew/Amharic interface
- Responsive design
- Google Analytics integration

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

### Development

Run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

### Build

Build the application for production:

```bash
pnpm build
```

### Start Production Server

Start the production server:

```bash
pnpm start
```

## Project Structure

```
/app
  layout.tsx          # Root layout with metadata and Google Analytics
  page.tsx           # Main page component
  globals.css        # Global styles
/public              # Static files
  favicon.ico
  /img               # Icons and images
```

## Technologies Used

- Next.js 16
- React 19
- TypeScript
- CSS3

## Radio Features

- **Live Stream**: Direct connection to KAN_REKA.mp3 stream
- **Scheduled Live Playback**: Optional browser-local autoplay for three editable
  Israel-time windows (06:00–07:00, 13:00–14:00, 19:00–20:00); disabled by
  default, with playback starting 30 seconds before and stopping one minute
  after each window. Browsers may block autoplay, in which case playback can be
  started manually.
- **Show Archives**: Integration with Omny.fm for show playback
- **Time-based Navigation**: Automatic selection of current show time
- **Date Selection**: Browse shows by date
- **Archive Selection**: Clicking Morning, Noon, or Evening applies the chosen show and the date in the dialog immediately. Date-only changes still require Apply.
- **Hebrew Interface**: Right-to-left layout support

## Shows Schedule

- **בוקר (Morning)**: 6:15 - 14:00
- **צהריים (Noon)**: 14:00 - 20:00  
- **ערב (Evening)**: 20:00 - 23:59oject setup
```
pnpm install
```

### Compiles and hot-reloads for development
```
pnpm serve
```

### Compiles and minifies for production
```
pnpm build
```

### Customize configuration
See [Configuration Reference](https://cli.vuejs.org/config/).
