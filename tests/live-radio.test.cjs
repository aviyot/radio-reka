const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = readFileSync(
  path.join(__dirname, "..", "components", "LiveRadio.tsx"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  },
});

function createRadio({ shouldAutoPlay = false, rejectPlay = false } = {}) {
  const exports = {};
  const refs = [];
  const states = [];
  const dependencies = [];
  const pendingEffects = [];
  let hookIndex = 0;
  let playCount = 0;
  let stopCount = 0;
  let playCountFromProps = 0;
  const audio = {
    paused: true,
    handlers: {},
    play() {
      playCount += 1;
      if (rejectPlay) return Promise.reject(new Error("NotAllowedError"));
      this.paused = false;
      this.handlers.onPlay();
      return Promise.resolve();
    },
    pause() {
      if (this.paused) return;
      this.paused = true;
      this.handlers.onPause();
    },
  };
  const liveSchedule = {
    autoPlayEnabled: false,
    windows: [
      { start: "06:00", end: "07:00" },
      { start: "13:00", end: "14:00" },
      { start: "19:00", end: "20:00" },
    ],
  };
  const jsx = (type, props, key) => ({ type, props, key });

  vm.runInNewContext(outputText, {
    exports,
    require(name) {
      if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
      if (name === "react-icons/fi") {
        return { FiClock: () => null, FiRadio: () => null };
      }
      if (name === "../lib/liveSchedule") {
        return { isValidLiveScheduleSettings: () => true };
      }
      if (name === "./PlayingIndicator") return { default: () => null };
      if (name === "react") {
        return {
          useRef(initialValue) {
            const index = hookIndex++;
            refs[index] ??= { current: initialValue };
            return refs[index];
          },
          useState(initialValue) {
            const index = hookIndex++;
            states[index] ??= initialValue;
            return [
              states[index],
              (value) => {
                states[index] =
                  typeof value === "function" ? value(states[index]) : value;
              },
            ];
          },
          useEffect(effect, nextDependencies) {
            const index = hookIndex++;
            const previous = dependencies[index];
            const changed =
              !previous ||
              nextDependencies.some((value, valueIndex) =>
                Object.is(value, previous[valueIndex]),
              );
            if (changed) {
              dependencies[index] = nextDependencies;
              pendingEffects.push(effect);
            }
          },
        };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
  });

  function render(nextShouldAutoPlay) {
    hookIndex = 0;
    pendingEffects.length = 0;
    const tree = exports.default({
      radioUrl: "https://example.test/live.mp3",
      isActive: false,
      shouldAutoPlay: nextShouldAutoPlay,
      liveSchedule,
      onLiveScheduleChange() {},
      liveScheduleError: null,
      onPlay: () => {
        playCountFromProps += 1;
      },
      onStop: () => {
        stopCount += 1;
      },
    });
    const audioNode = find(tree, (node) => node.type === "audio");
    audioNode.props.ref.current = audio;
    audio.handlers = audioNode.props;
    pendingEffects.forEach((effect) => effect());
    return tree;
  }

  return {
    audio,
    render,
    getPlayCount: () => playCount,
    getStopCount: () => stopCount,
    getPlayCountFromProps: () => playCountFromProps,
  };
}

function find(node, predicate) {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = find(child, predicate);
      if (found) return found;
    }
    return undefined;
  }
  if (predicate(node)) return node;
  return find(node.props?.children, predicate);
}

test("scheduled playback starts at the active window and stops after it", () => {
  const radio = createRadio();
  radio.render(true);
  assert.equal(radio.getPlayCount(), 1);
  assert.equal(radio.audio.paused, false);
  radio.render(false);
  assert.equal(radio.audio.paused, true);
  assert.equal(radio.getStopCount(), 1);
});

test("schedule controls are available beside the live broadcast heading", () => {
  const radio = createRadio();
  const tree = radio.render(false);
  const header = find(tree, (node) =>
    node.props?.className?.includes("border-b border-slate-200"),
  );
  assert.ok(find(header, (node) => node.props?.role === "switch"));

  const scheduleButton = find(
    header,
    (node) =>
      node.type === "button" &&
      node.props?.["aria-controls"] === "live-schedule-settings",
  );
  assert.ok(scheduleButton);
  scheduleButton.props.onClick();

  const expandedTree = radio.render(false);
  const settings = find(
    expandedTree,
    (node) => node.props?.id === "live-schedule-settings",
  );
  const timeInput = find(
    settings,
    (node) => node.type === "input" && node.props.type === "time",
  );
  assert.ok(timeInput);
  assert.match(timeInput.props.className, /min-w-28/);
  assert.match(timeInput.props.className, /max-w-36/);
  assert.equal(timeInput.props["aria-label"], "שעת התחלה, בוקר");
  assert.ok(find(settings, (node) => node.props?.children === "צהריים"));
});

test("autoplay rejection is reported and manual play remains available", async () => {
  const radio = createRadio({ rejectPlay: true });
  const tree = radio.render(true);
  await Promise.resolve();
  const updatedTree = radio.render(true);
  assert.equal(
    find(updatedTree, (node) => node.props?.role === "status")?.props.children,
    "הדפדפן חסם הפעלה אוטומטית. לחצו על ניגון כדי להתחיל להאזין.",
  );
  const audioNode = find(tree, (node) => node.type === "audio");
  radio.audio.paused = false;
  audioNode.props.onPlay();
  assert.equal(radio.getPlayCountFromProps(), 1);
  radio.render(false);
  assert.equal(radio.audio.paused, true);
});
