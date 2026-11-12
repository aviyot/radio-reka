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

function createHook(navigator) {
  const states = [];
  const errors = [];
  let cursor = 0;
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = initial;
      return [
        states[index],
        (value) => {
          states[index] =
            typeof value === "function" ? value(states[index]) : value;
        },
      ];
    },
    useEffect() {},
    useMemo: (callback) => callback(),
    useRef: (current) => ({ current }),
  };
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    navigator,
    process: { env: { NODE_ENV: "test" } },
    console: { error: (...args) => errors.push(args) },
    require: (name) => {
      if (name === "react") return react;
      if (name === "../package.json") return require("../package.json");
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return {
    errors,
    render() {
      cursor = 0;
      return exports.usePWA();
    },
  };
}

test("shows checking until the update completes, then reports up-to-date", async () => {
  let finishUpdate;
  const pendingUpdate = new Promise((resolve) => {
    finishUpdate = resolve;
  });
  const hook = createHook({
    serviceWorker: {
      getRegistration: async () => ({ update: () => pendingUpdate }),
    },
  });
  const checking = hook.render().checkForUpdates();
  assert.equal(hook.render().updateCheckStatus, "checking");
  finishUpdate();
  await checking;
  assert.equal(hook.render().updateCheckStatus, "up-to-date");
});

test("reports installing and waiting updates", async () => {
  for (const worker of ["installing", "waiting"]) {
    const registration = { update: async () => {} };
    const hook = createHook({
      serviceWorker: { getRegistration: async () => registration },
    });
    registration.update = async () => {
      registration[worker] = {};
    };
    await hook.render().checkForUpdates();
    assert.equal(hook.render().updateCheckStatus, "update-available");
  }
});

test("reports unavailable when service workers or registration are missing", async () => {
  for (const navigator of [
    {},
    { serviceWorker: { getRegistration: async () => undefined } },
  ]) {
    const hook = createHook(navigator);
    await hook.render().checkForUpdates();
    assert.equal(hook.render().updateCheckStatus, "unavailable");
  }
});

test("reports and logs registration and update failures, and allows retry", async () => {
  for (const operation of ["getRegistration", "update"]) {
    const failure = new Error("Network failure");
    const registration = { update: async () => {} };
    const serviceWorker = { getRegistration: async () => registration };
    (operation === "update" ? registration : serviceWorker)[operation] =
      async () => {
        throw failure;
      };
    const hook = createHook({ serviceWorker });
    await hook.render().checkForUpdates();
    assert.equal(hook.render().updateCheckStatus, "error");
    assert.equal(hook.errors[0][1], failure);
    registration.update = async () => {};
    serviceWorker.getRegistration = async () => registration;
    await hook.render().checkForUpdates();
    assert.equal(hook.render().updateCheckStatus, "up-to-date");
  }
});
