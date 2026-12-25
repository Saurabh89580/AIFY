import { describe, expect, it } from "vitest";
import { runInSandbox } from "@/features/executions/lib/sandbox";

describe("runInSandbox", () => {
  it("returns the result and what was logged", async () => {
    const code = `console.log("total", { a: 1 }); return input.prices.map((p) => p * 2);`;
    expect(await runInSandbox(code, { prices: [1, 2] })).toEqual({
      result: [2, 4],
      logs: ['total {"a":1}'],
    });
    expect((await runInSandbox("", null)).result).toBeNull();
  });

  it("can't reach the server it runs on", async () => {
    const code = `return [typeof process, typeof require, typeof fetch, typeof __log,
      typeof globalThis.constructor.constructor("return globalThis")().process]`;
    expect((await runInSandbox(code, null)).result).toEqual(
      Array(5).fill("undefined"),
    );
  });

  it("keeps nothing between two runs", async () => {
    await runInSandbox("globalThis.secret = 1; Array.prototype.x = 1;", null);
    const code = "return [typeof secret, typeof [].x]";
    expect((await runInSandbox(code, null)).result).toEqual([
      "undefined",
      "undefined",
    ]);
  });

  it("stops endless loops and code that uses too much memory", async () => {
    await expect(runInSandbox("while (true) {}", null)).rejects.toThrow(
      "longer than 1 second",
    );
    await expect(
      runInSandbox(
        "const a = []; while (true) a.push('x'.repeat(1e6) + a.length)",
        null,
      ),
    ).rejects.toThrow(/(longer than|too much memory)/);
    expect((await runInSandbox("return 1", null)).result).toBe(1);
  });

  it("explains mistakes in the code", async () => {
    await expect(runInSandbox("return nope.x", null)).rejects.toThrow(
      "ReferenceError",
    );
    await expect(runInSandbox("return (", null)).rejects.toThrow("SyntaxError");
    await expect(runInSandbox("throw 'stop'", null)).rejects.toThrow("stop");
  });

  it("limits the logs and the result", async () => {
    const { logs } = await runInSandbox(
      "for (let i = 0; i < 200; i++) console.log('x'.repeat(5000))",
      null,
    );
    expect(logs).toHaveLength(50);
    expect(logs[0]).toHaveLength(1000);
    await expect(
      runInSandbox("return 'x'.repeat(300000)", null),
    ).rejects.toThrow("200 KB");
  });
});
