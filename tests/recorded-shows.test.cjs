const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const showsSource = readFileSync(
  path.join(__dirname, "..", "lib", "shows.ts"),
  "utf8",
);
const showsOutput = ts.transpileModule(showsSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

const source = readFileSync(
  path.join(__dirname, "..", "components", "RecordedShows.tsx"),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
  },
});

function createPlayer(initialShow = "amharit", initialDate = "2025-07-28") {
  const showsExports = {};
  vm.runInNewContext(showsOutput, {
    exports: showsExports,
    Intl,
    Date,
  });

  const states = [];
  let cursor = 0;
  const exports = {};
  const jsx = (type, props, key) => ({ type, props, key });
  vm.runInNewContext(outputText, {
    exports,
    setTimeout() {},
    clearTimeout() {},
    Intl,
    require: (name) => {
      if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
      if (name === "react-icons/fi") return {};
      if (name === "./PlayingIndicator") return { default: () => null };
      if (name === "../lib/supportInfo") return { setSelectedShowInfo() {} };
      if (name === "../lib/shows") return showsExports;
      if (name === "react") {
        return {
          useRef: (current) => ({ current }),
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
          useCallback: (callback) => callback,
        };
      }
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return (nextProps = {}) => {
    cursor = 0;
    return exports.default({ initialShow, initialDate, ...nextProps });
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

const dateInput = (tree) => find(tree, (node) => node.props?.type === "date");
const iframe = (tree) => find(tree, (node) => node.type === "iframe");
const applyButton = (tree) =>
  find(
    tree,
    (node) =>
      node.type === "button" &&
      node.props.children.trim?.() === "\u05d4\u05d7\u05dc",
  );
const openDialog = (tree) =>
  find(
    tree,
    (node) => node.type === "button" && node.props.title && node.props.children?.[1]?.type === "span",
  ).props.onClick();

test("each broadcast time applies immediately and closes the dialog", () => {
  for (const show of ["amharit", "kan-amhari-noon", "evenign-news-amharit"]) {
    const render = createPlayer(show === "amharit" ? "evenign-news-amharit" : "amharit");
    const original = iframe(render()).props.src;
    openDialog(render());
    const button = find(render(), (node) => node.type === "button" && node.key === show);
    button.props.onClick();
    const tree = render();
    assert.notEqual(iframe(tree).props.src, original);
    assert.equal(iframe(tree).props.src, `https://omny.fm/shows/${show}/28-7-2025/embed`);
    assert.equal(dateInput(tree), undefined);
  }
});

test("changing only the date waits for Apply and preserves the show", () => {
  const render = createPlayer("kan-amhari-noon");
  const original = iframe(render()).props.src;
  openDialog(render());
  dateInput(render()).props.onChange({ target: { value: "2025-07-20" } });
  assert.equal(iframe(render()).props.src, original);
  assert.ok(dateInput(render()));
  applyButton(render()).props.onClick();
  const tree = render();
  assert.equal(iframe(tree).props.src, "https://omny.fm/shows/kan-amhari-noon/20-7-2025/embed");
  assert.equal(dateInput(tree), undefined);
});

test("selecting a time uses the date currently chosen in the dialog", () => {
  const render = createPlayer();
  openDialog(render());
  dateInput(render()).props.onChange({ target: { value: "2025-07-20" } });
  find(render(), (node) => node.type === "button" && node.key === "evenign-news-amharit")
    .props.onClick();
  assert.equal(
    iframe(render()).props.src,
    "https://omny.fm/shows/evenign-news-amharit/20-7-2025/embed",
  );
});

test("prop updates do not overwrite a user's manual date or show selection", () => {
  const render = createPlayer("amharit", "2025-07-28");
  openDialog(render());
  dateInput(render()).props.onChange({ target: { value: "2025-07-20" } });
  find(render(), (node) => node.type === "button" && node.key === "kan-amhari-noon")
    .props.onClick();

  const treeAfterPropChange = render({
    initialShow: "evenign-news-amharit",
    initialDate: "2025-07-29",
  });
  assert.equal(
    iframe(treeAfterPropChange).props.src,
    "https://omny.fm/shows/kan-amhari-noon/20-7-2025/embed",
  );
});

const israelDate = (offsetDays) => {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - offsetDays);
  return date.toISOString().slice(0, 10);
};

test("today and yesterday quick buttons set the dialog date", () => {
  for (const [label, offset] of [["\u05d4\u05d9\u05d5\u05dd", 0], ["\u05d0\u05ea\u05de\u05d5\u05dc", 1]]) {
    const render = createPlayer();
    openDialog(render());
    find(render(), (node) => node.type === "button" && node.key === label).props.onClick();
    assert.equal(dateInput(render()).props.value, israelDate(offset));
  }
});

test("clicking the backdrop closes the dialog but clicking inside does not", () => {
  const render = createPlayer();
  openDialog(render());
  const backdrop = () =>
    find(render(), (node) => node.props?.className?.includes?.("fixed inset-0"));
  const dialog = find(backdrop(), (node) => node.props?.role === "dialog");
  backdrop().props.onClick({ target: dialog, currentTarget: {} });
  assert.ok(dateInput(render()));
  const target = {};
  backdrop().props.onClick({ target, currentTarget: target });
  assert.equal(dateInput(render()), undefined);
});

test("selector label shows the weekday and no selection prefix", () => {
  const render = createPlayer("amharit");
  const label = find(
    render(),
    (node) => node.type === "button" && node.props.title && node.props.children?.[1]?.type === "span",
  ).props.children[1].props.children.join("");
  assert.equal(label, "\u05d1\u05d5\u05e7\u05e8 \u2022 \u05d9\u05d5\u05dd \u05e9\u05e0\u05d9 28.7.2025");
});
