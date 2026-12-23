const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const helperSource = readFileSync(
  path.join(__dirname, "..", "lib", "liveSchedule.ts"),
  "utf8",
);
const hookSource = readFileSync(
  path.join(__dirname, "..", "hooks", "useLiveSchedule.ts"),
  "utf8",
);
const helperOutput = ts.transpileModule(helperSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const hookOutput = ts.transpileModule(hookSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

function createHook(savedValue = null) {
  const helperExports = {};
  vm.runInNewContext(helperOutput, {
    exports: helperExports,
    Intl,
    JSON,
  });

  const storedValues = new Map();
  if (savedValue !== null) {
    storedValues.set(
      helperExports.LIVE_SCHEDULE_STORAGE_KEY,
      savedValue,
    );
  }
  const window = {
    localStorage: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value),
    },
  };
  const hookExports = {};
  vm.runInNewContext(hookOutput, {
    exports: hookExports,
    window,
    JSON,
    require(name) {
      if (name === "../lib/liveSchedule") return helperExports;
      if (name === "react") {
        return {
          useCallback: (callback) => callback,
          useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
        };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
  });

  return {
    render: () => hookExports.default(),
    storedValues,
    storageKey: helperExports.LIVE_SCHEDULE_STORAGE_KEY,
  };
}

test("local schedule settings persist and load from saved browser data", () => {
  const hook = createHook();
  const initial = hook.render();
  initial.updateSettings((current) => ({
    ...current,
    autoPlayEnabled: true,
    windows: current.windows.map((window, index) =>
      index === 0 ? { ...window, start: "05:45" } : window,
    ),
  }));

  const saved = JSON.parse(hook.storedValues.get(hook.storageKey));
  assert.equal(saved.autoPlayEnabled, true);
  assert.equal(saved.windows[0].start, "05:45");
  const reloaded = createHook(JSON.stringify(saved));
  assert.equal(reloaded.render().settings.windows[0].start, "05:45");
});

test("invalid saved settings show an error and fall back to defaults", () => {
  const hook = createHook("{");
  const result = hook.render();
  assert.equal(result.settings.autoPlayEnabled, false);
  assert.match(result.storageError, /אינן תקינות/);
});
