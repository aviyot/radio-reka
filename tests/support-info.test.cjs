const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.join(__dirname, "..", "lib", "supportInfo.ts"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});

const { version } = require("../package.json");

function load(userAgent) {
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    Date,
    encodeURIComponent,
    navigator: { userAgent, language: "he-IL" },
    window: { screen: { width: 390, height: 844 }, innerWidth: 390, innerHeight: 760 },
    require: (name) => {
      if (name === "../package.json") return { version };
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

test("support message includes device details and the selected show", () => {
  const lib = load(ANDROID_CHROME);
  lib.setSelectedShowInfo({ show: "ערב", date: "יום שני 7.12.2026" });
  const message = lib.buildSupportMessage({ isInstalled: true });
  for (const expected of [
    `גרסה: v${version}`,
    "סטטוס התקנה: מותקן",
    "מערכת הפעלה: Android 14",
    "דפדפן: Chrome 131",
    "גודל מסך: 390x844 (חלון 390x760)",
    "שפת הדפדפן: he-IL",
    "תאריך ושעה: ",
    "תוכנית נבחרת: ערב • יום שני 7.12.2026",
  ]) {
    assert.ok(message.includes(expected), `missing "${expected}"`);
  }
});

test("detects iOS Safari and builds an encoded WhatsApp URL", () => {
  const lib = load(IPHONE_SAFARI);
  assert.equal(lib.detectOS(IPHONE_SAFARI), "iOS 17.5");
  assert.equal(lib.detectBrowser(IPHONE_SAFARI), "Safari 17");
  const url = lib.buildSupportWhatsAppUrl({ isInstalled: false });
  assert.ok(url.startsWith("https://wa.me/972503882252?text="));
  const text = decodeURIComponent(url.split("?text=")[1]);
  assert.ok(text.includes("סטטוס התקנה: לא מותקן"));
  assert.ok(!text.includes("תוכנית נבחרת"));
});
