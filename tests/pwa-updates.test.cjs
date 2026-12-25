const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.join(__dirname, "..", "hooks", "usePWA.ts"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});

for (const readyState of ["complete", "loading"]) {
  test(`registers automatic updates without reloading the page (${readyState})`, async () => {
    const effects = [];
    const subscriptions = [];
    const windowListeners = new Map();
    const registrationListeners = new Map();
    const workerListeners = new Map();
    const registrations = [];
    let reloads = 0;
    const registration = {
      installing: {
        state: "installed",
        addEventListener: (type, callback) => workerListeners.set(type, callback),
        postMessage() {},
      },
      addEventListener: (type, callback) =>
        registrationListeners.set(type, callback),
    };
    const exports = {};
    vm.runInNewContext(outputText, {
      exports,
      process: { env: { NODE_ENV: "production" } },
      console: { log() {}, warn() {} },
      document: { readyState },
      navigator: {
        userAgent: "",
        onLine: true,
        serviceWorker: {
          controller: {},
          register: async (url) => {
            registrations.push(url);
            return registration;
          },
        },
      },
      window: {
        navigator: {},
        matchMedia: () => ({
          matches: false,
          addEventListener() {},
          removeEventListener() {},
        }),
        location: { reload: () => reloads++ },
        addEventListener: (type, callback) => windowListeners.set(type, callback),
        removeEventListener: (type) => windowListeners.delete(type),
      },
      require: (name) => {
        if (name === "react") {
          return {
            useState: (initial) => [initial, () => {}],
            useEffect: (effect) => effects.push(effect),
            useMemo: (callback) => callback(),
            useRef: (current) => ({ current }),
            useSyncExternalStore: (subscribe, getSnapshot) => {
              subscriptions.push(subscribe);
              return getSnapshot();
            },
          };
        }
        if (name === "../package.json") return require("../package.json");
        throw new Error(`Unexpected import: ${name}`);
      },
    });

    exports.usePWA();
    const cleanups = [
      ...subscriptions.map((subscribe) => subscribe(() => {})),
      ...effects.map((effect) => effect()),
    ];
    if (readyState === "loading") {
      assert.deepEqual(registrations, []);
      assert.equal(typeof windowListeners.get("load"), "function");
      windowListeners.get("load")();
    }
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(registrations, [
      `/sw.js?v=${require("../package.json").version}`,
    ]);

    registrationListeners.get("updatefound")?.();
    workerListeners.get("statechange")?.();
    assert.equal(reloads, 0, "installing an update must not interrupt playback");

    cleanups.forEach((cleanup) => cleanup?.());
    assert.equal(windowListeners.size, 0);
  });
}
