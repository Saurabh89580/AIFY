import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  BlockedAddressError,
  HttpStatusError,
  isPrivateAddress,
  safeFetch,
} from "@/lib/safe-fetch";

describe("isPrivateAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "::1",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
  ])("blocks %s", (address) => {
    expect(isPrivateAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "172.32.0.1", "2606:4700::1111"])(
    "allows %s",
    (address) => {
      expect(isPrivateAddress(address)).toBe(false);
    },
  );
});

describe("safeFetch", () => {
  let server: Server;
  let requests = 0;
  let url = "";

  beforeAll(async () => {
    server = createServer((request, response) => {
      requests += 1;
      if (request.url === "/missing") {
        response.writeHead(404).end("nothing here");
      } else if (request.url === "/large") {
        response.end("x".repeat(1024 * 1024 + 1));
      } else {
        request.pipe(response);
      }
    });
    await new Promise<void>((resolve) => server.listen(0, "0.0.0.0", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());
  afterEach(() => {
    delete process.env.ALLOW_PRIVATE_NETWORK_REQUESTS;
    requests = 0;
  });

  it("never connects to a private address, however it is written", async () => {
    const { port } = new URL(url);
    for (const host of ["127.0.0.1", "localhost", "2130706433", "[::1]"]) {
      await expect(safeFetch(`http://${host}:${port}`)).rejects.toThrow(
        BlockedAddressError,
      );
    }
    expect(requests).toBe(0);
  });

  it("refuses protocols other than http and https", async () => {
    await expect(safeFetch("file:///etc/passwd")).rejects.toThrow(
      "Unsupported URL protocol",
    );
  });

  it("sends the body and returns the response", async () => {
    process.env.ALLOW_PRIVATE_NETWORK_REQUESTS = "true";
    const response = await safeFetch(url, { method: "POST", body: '{"a":1}' });
    expect(response).toMatchObject({ status: 200, text: '{"a":1}' });
  });

  it("fails on error statuses and says which can be retried", async () => {
    process.env.ALLOW_PRIVATE_NETWORK_REQUESTS = "true";
    const error = await safeFetch(`${url}/missing`).catch((e) => e);
    expect(error).toBeInstanceOf(HttpStatusError);
    expect(error.isRetryable).toBe(false);
    expect(error.message).toContain("404 Not Found: nothing here");
    expect(new HttpStatusError(503, "", "").isRetryable).toBe(true);
  });

  it("stops reading responses that are too large", async () => {
    process.env.ALLOW_PRIVATE_NETWORK_REQUESTS = "true";
    await expect(safeFetch(`${url}/large`)).rejects.toThrow("1 MB limit");
  });
});
