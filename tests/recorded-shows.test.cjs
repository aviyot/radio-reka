const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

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

function createPlayer(initialShow = "amharit") {
  const states = [];
  let cursor = 0;
  const exports = {};
  const jsx = (type, props, key) => ({ type, props, key });
  vm.runInNewContext(outputText, {
    exports,
    setTimeout() {},
    require: (name) => {
      if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
      if (name === "react-icons/fi") return {};
      if (name === "react") {
        return {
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
  return () => {
    cursor = 0;
    return exports.default({ initialShow });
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
