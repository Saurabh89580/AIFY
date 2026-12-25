/**
 * Source of the thread that a sandbox runs in. It is plain JavaScript in a
 * string, because the bundler can't build a separate file for a worker thread.
 *
 * QuickJS checks its own time limit only between operations of the code, which
 * is why the thread can also be stopped from outside.
 */
export const SANDBOX_WORKER_SOURCE = `
const { parentPort, workerData } = require("node:worker_threads");
const { limits } = workerData;

const describeError = (error) => {
  if (typeof error !== "object" || error === null) return String(error);
  if (error.message === "interrupted") return limits.timeMessage;
  if (error.message === "out of memory") return "The code used too much memory";
  return (error.name || "Error") + ": " + (error.message || "");
};

// Runs inside QuickJS. The code can't reach __log or __input itself.
const PRELUDE = \`const __run = (() => {
  const log = globalThis.__log;
  const input = JSON.parse(globalThis.__input);
  delete globalThis.__log;
  delete globalThis.__input;
  const format = (value) =>
    typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
  globalThis.console = { log: (...values) => log(values.map(format).join(" ")) };
  return (main) => JSON.stringify(main(input)) ?? "null";
})();\`;

const run = async () => {
  const { newQuickJSWASMModuleFromVariant } = require("quickjs-emscripten-core");
  const variant = require("@jitl/quickjs-singlefile-cjs-release-sync");
  const quickJs = await newQuickJSWASMModuleFromVariant(variant);
  const runtime = quickJs.newRuntime();
  runtime.setMemoryLimit(limits.memoryBytes);
  runtime.setMaxStackSize(limits.stackBytes);
  const vm = runtime.newContext();

  const logs = [];
  const log = vm.newFunction("log", (line) => {
    if (logs.length < limits.logLines) {
      logs.push(vm.getString(line).slice(0, limits.logLength));
    }
  });
  vm.setProp(vm.global, "__log", log);
  vm.setProp(vm.global, "__input", vm.newString(workerData.input));

  parentPort.postMessage({ type: "started" });
  const deadline = Date.now() + limits.timeMs;
  runtime.setInterruptHandler(() => Date.now() > deadline);
  const evaluation = vm.evalCode(
    PRELUDE + "\\n__run((input) => {\\n" + workerData.code + "\\n});",
    "code.js",
  );
  if (evaluation.error) {
    return { type: "error", message: describeError(vm.dump(evaluation.error)) };
  }
  return { type: "done", json: vm.getString(evaluation.value), logs };
};

run().then((message) => parentPort.postMessage(message));
`;
