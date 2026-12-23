const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.join(__dirname, "..", "lib", "liveSchedule.ts"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});
const moduleExports = {};
vm.runInNewContext(outputText, { exports: moduleExports, Intl, JSON });

test("defaults to three Israel-time broadcast windows with automation disabled", () => {
  assert.equal(
    moduleExports.DEFAULT_LIVE_SCHEDULE_SETTINGS.autoPlayEnabled,
    false,
  );
  assert.deepEqual(
    JSON.parse(
      JSON.stringify(moduleExports.DEFAULT_LIVE_SCHEDULE_SETTINGS.windows),
    ),
    [
      { start: "06:00", end: "07:00" },
      { start: "13:00", end: "14:00" },
      { start: "19:00", end: "20:00" },
    ],
  );
});

test("autoplay begins 30 seconds early and stops 60 seconds after a window", () => {
  const windows = [{ start: "06:00", end: "07:00" }];
  assert.equal(
    moduleExports.isWithinBroadcastPlaybackWindow(
      new Date("2025-01-15T03:59:29Z"),
      windows,
    ),
    false,
  );
  assert.equal(
    moduleExports.isWithinBroadcastPlaybackWindow(
      new Date("2025-01-15T03:59:30Z"),
      windows,
    ),
    true,
  );
  assert.equal(
    moduleExports.isWithinBroadcastPlaybackWindow(
      new Date("2025-01-15T04:00:00Z"),
      windows,
    ),
    true,
  );
  assert.equal(
    moduleExports.isWithinBroadcastPlaybackWindow(
      new Date("2025-01-15T05:00:59Z"),
      windows,
    ),
    true,
  );
  assert.equal(
    moduleExports.isWithinBroadcastPlaybackWindow(
      new Date("2025-01-15T05:01:00Z"),
      windows,
    ),
    false,
  );
});

test("settings parser rejects malformed, overlapping, and unsafe saved schedules", () => {
  assert.equal(moduleExports.parseLiveScheduleSettings("{"), null);
  assert.equal(
    moduleExports.parseLiveScheduleSettings(
      JSON.stringify({
        autoPlayEnabled: true,
        windows: [null, null, null],
      }),
    ),
    null,
  );
  assert.equal(
    moduleExports.isValidLiveScheduleSettings({
      autoPlayEnabled: true,
      windows: [
        { start: "06:00", end: "08:00" },
        { start: "07:00", end: "09:00" },
        { start: "19:00", end: "20:00" },
      ],
    }),
    false,
  );
});

test("saved settings round-trip only when all three ranges are valid", () => {
  const settings = {
    autoPlayEnabled: true,
    windows: [
      { start: "05:30", end: "06:30" },
      { start: "13:00", end: "14:00" },
      { start: "19:00", end: "20:00" },
    ],
  };
  assert.deepEqual(
    JSON.parse(
      JSON.stringify(
        moduleExports.parseLiveScheduleSettings(JSON.stringify(settings)),
      ),
    ),
    settings,
  );
});
