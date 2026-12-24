import { lookup as dnsLookup } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Agent, buildConnector, fetch as undiciFetch } from "undici";

const TIMEOUT_MS = 30_000;
const MAX_RESPONSE_BYTES = 1024 * 1024;

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

export class BlockedAddressError extends Error {
  constructor(host: string) {
    super(`Requests to private network addresses are not allowed (${host})`);
    this.name = "BlockedAddressError";
  }
}

export class HttpStatusError extends Error {
  constructor(
    readonly status: number,
    statusText: string,
    body: string,
  ) {
    super(
      `Request failed with status ${status} ${statusText}`.trim() +
        (body ? `: ${body.slice(0, 300)}` : ""),
    );
    this.name = "HttpStatusError";
  }

  /** Client errors fail the same way every time, except timeouts and limits. */
  get isRetryable() {
    return this.status >= 500 || this.status === 408 || this.status === 429;
  }
}

/** BlockList also matches IPv4 addresses written as IPv6 (::ffff:127.0.0.1). */
export const isPrivateAddress = (address: string) =>
  blocked.check(address, isIP(address) === 6 ? "ipv6" : "ipv4");

const allowsPrivateNetwork = () =>
  process.env.ALLOW_PRIVATE_NETWORK_REQUESTS === "true";

const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 0);
    const isBlocked =
      !allowsPrivateNetwork() &&
      addresses.some(({ address }) => isPrivateAddress(address));
    if (isBlocked) return callback(new BlockedAddressError(hostname), "", 0);
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

/**
 * The check runs when the socket is opened, on the address it connects to. That
 * covers redirects and DNS answers that change between a check and the request.
 */
const connect = buildConnector({ lookup: guardedLookup, timeout: 10_000 });
const agent = new Agent({
  connect: (options, callback) => {
    const host = options.hostname.replace(/^\[|\]$/g, "");
    if (isIP(host) && isPrivateAddress(host) && !allowsPrivateNetwork()) {
      callback(new BlockedAddressError(host), null);
      return;
    }
    connect(options, callback);
  },
});

const readBody = async (
  body: AsyncIterable<Uint8Array> | null,
): Promise<string> => {
  if (!body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of body) {
    size += chunk.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      throw new Error("The response is larger than the 1 MB limit");
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
};

interface SafeFetchOptions {
  method?: string;
  /** Sent as JSON. */
  body?: string;
  headers?: Record<string, string>;
}

/**
 * fetch for URLs that users type in: refuses private network addresses (SSRF),
 * and limits the time and response size.
 */
export const safeFetch = async (
  url: string,
  { method = "GET", body, headers }: SafeFetchOptions = {},
) => {
  const { protocol } = new URL(url);
  if (protocol !== "http:" && protocol !== "https:") {
    throw new TypeError(`Unsupported URL protocol "${protocol}"`);
  }

  try {
    const response = await undiciFetch(url, {
      method,
      body,
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        ...headers,
      },
      dispatcher: agent,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const text = await readBody(response.body);
    if (!response.ok) {
      throw new HttpStatusError(response.status, response.statusText, text);
    }
    return {
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get("content-type") ?? "",
      text,
    };
  } catch (error) {
    // undici reports every connection problem as "fetch failed".
    if (error instanceof TypeError && error.cause instanceof Error) {
      throw error.cause;
    }
    throw error;
  }
};
