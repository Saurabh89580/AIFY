import { Worker } from "node:worker_threads";
import { SANDBOX_WORKER_SOURCE } from "./sandbox-worker";

const LIMITS = {
  timeMs: 1000,
  timeMessage: "The code ran longer than 1 second",
  memoryBytes: 32 * 1024 * 1024,
  // More than this overflows the stack of the WebAssembly module itself.
  stackBytes: 64 * 1024,
  logLines: 50,
  logLength: 1000,
};
/** For code that keeps QuickJS from checking its own time limit. */
const KILL_AFTER_MS = LIMITS.timeMs + 500;
const START_TIMEOUT_MS = 10_000;
const MAX_RESULT_LENGTH = 200_000;

/** The code itself is wrong, or went over a limit. A retry can't help. */
export class SandboxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SandboxError";
  }
}

type WorkerMessage =
  | { type: "started" }
  | { type: "error"; message: string }
  | { type: "done"; json: string; logs: string[] };

const runWorker = (code: string, input: string) => {
  const worker = new Worker(SANDBOX_WORKER_SOURCE, {
    eval: true,
    // Nothing to find here, even for code that would escape from QuickJS.
    env: {},
    workerData: { code, input, limits: LIMITS },
  });

  let timer: NodeJS.Timeout;
  const finished = new Promise<{ json: string; logs: string[] }>(
    (resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error("The sandbox didn't start in time")),
        START_TIMEOUT_MS,
      );
      worker.on("message", (message: WorkerMessage) => {
        if (message.type === "started") {
          clearTimeout(timer);
          timer = setTimeout(
            () => reject(new SandboxError(LIMITS.timeMessage)),
            KILL_AFTER_MS,
          );
        } else if (message.type === "error") {
          reject(new SandboxError(message.message));
        } else {
          resolve(message);
        }
      });
      worker.on("error", reject);
      worker.on("exit", () => reject(new Error("The sandbox stopped early")));
    },
  );
  return finished.finally(() => {
    clearTimeout(timer);
    return worker.terminate();
  });
};

/**
 * Runs JavaScript in its own QuickJS engine, compiled to WebAssembly, in its
 * own thread. The code gets `input` and `console.log`, and nothing else: no
 * network, no files, no environment variables and no access to this process.
 */
export const runInSandbox = async (code: string, input: unknown) => {
  const { json, logs } = await runWorker(code, JSON.stringify(input ?? null));
  if (json.length > MAX_RESULT_LENGTH) {
    throw new SandboxError("The result is larger than the 200 KB limit");
  }
  return { result: JSON.parse(json) as unknown, logs };
};
