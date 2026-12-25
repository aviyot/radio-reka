const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.join(__dirname, "..", "lib", "shows.ts"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});

const shows = {};
vm.runInNewContext(outputText, {
  exports: shows,
  Intl,
  Date,
});

test("returns the latest completed show across all 24 Israel hours in winter (UTC+2)", () => {
  // 2025-01-15 is in Israel Standard Time (UTC+2)
  const cases = [
    ["2025-01-15T03:30:00Z", "evenign-news-amharit", "2025-01-14"], // 05:30 IST
    ["2025-01-15T04:30:00Z", "evenign-news-amharit", "2025-01-14"], // 06:30 IST
    ["2025-01-15T05:00:00Z", "amharit", "2025-01-15"], // 07:00 IST
    ["2025-01-15T10:59:00Z", "amharit", "2025-01-15"], // 12:59 IST
    ["2025-01-15T11:30:00Z", "amharit", "2025-01-15"], // 13:30 IST (during live noon)
    ["2025-01-15T12:00:00Z", "kan-amhari-noon", "2025-01-15"], // 14:00 IST
    ["2025-01-15T16:59:00Z", "kan-amhari-noon", "2025-01-15"], // 18:59 IST
    ["2025-01-15T17:30:00Z", "kan-amhari-noon", "2025-01-15"], // 19:30 IST (during live evening)
    ["2025-01-15T18:00:00Z", "evenign-news-amharit", "2025-01-15"], // 20:00 IST
    ["2025-01-15T21:59:00Z", "evenign-news-amharit", "2025-01-15"], // 23:59 IST
  ];

  for (const [iso, expectedShow, expectedDate] of cases) {
    const now = new Date(iso);
    assert.equal(shows.getLatestCompletedShow(now), expectedShow, `show at ${iso}`);
    assert.equal(shows.getLatestShowDate(now), expectedDate, `date at ${iso}`);
  }
});

test("returns the latest completed show across all 24 Israel hours in summer (UTC+3)", () => {
  // 2025-07-15 is in Israel Daylight Time (UTC+3)
  const cases = [
    ["2025-07-15T02:30:00Z", "evenign-news-amharit", "2025-07-14"], // 05:30 IDT
    ["2025-07-15T03:30:00Z", "evenign-news-amharit", "2025-07-14"], // 06:30 IDT
    ["2025-07-15T04:00:00Z", "amharit", "2025-07-15"], // 07:00 IDT
    ["2025-07-15T09:59:00Z", "amharit", "2025-07-15"], // 12:59 IDT
    ["2025-07-15T10:30:00Z", "amharit", "2025-07-15"], // 13:30 IDT (during live noon)
    ["2025-07-15T11:00:00Z", "kan-amhari-noon", "2025-07-15"], // 14:00 IDT
    ["2025-07-15T15:59:00Z", "kan-amhari-noon", "2025-07-15"], // 18:59 IDT
    ["2025-07-15T16:30:00Z", "kan-amhari-noon", "2025-07-15"], // 19:30 IDT (during live evening)
    ["2025-07-15T17:00:00Z", "evenign-news-amharit", "2025-07-15"], // 20:00 IDT
    ["2025-07-15T20:59:00Z", "evenign-news-amharit", "2025-07-15"], // 23:59 IDT
  ];

  for (const [iso, expectedShow, expectedDate] of cases) {
    const now = new Date(iso);
    assert.equal(shows.getLatestCompletedShow(now), expectedShow, `show at ${iso}`);
    assert.equal(shows.getLatestShowDate(now), expectedDate, `date at ${iso}`);
  }
});

test("formats Omny and Hebrew display dates without local timezone shift", () => {
  assert.equal(shows.formatOmnyDate("2025-07-28"), "28-7-2025");
  assert.equal(shows.formatOmnyDate("2025-01-05"), "5-1-2025");
  assert.equal(shows.formatHebrewDisplayDate("2025-07-28"), "יום שני 28.7.2025");
  assert.equal(shows.formatHebrewDisplayDate(""), "טוען...");
  assert.equal(shows.formatHebrewDisplayDate("2025-02-30"), "תאריך לא תקין");
});

test("adjusts today's unstarted show back to yesterday and leaves past dates untouched", () => {
  // 2025-07-15 10:00 IDT (07:00 UTC)
  const now = new Date("2025-07-15T07:00:00Z");
  assert.equal(shows.getAdjustedShowDate("2025-07-15", "amharit", now), "2025-07-15");
  assert.equal(shows.getAdjustedShowDate("2025-07-15", "kan-amhari-noon", now), "2025-07-14");
  assert.equal(shows.getAdjustedShowDate("2025-07-15", "evenign-news-amharit", now), "2025-07-14");
  assert.equal(shows.getAdjustedShowDate("2025-07-10", "evenign-news-amharit", now), "2025-07-10");
});
