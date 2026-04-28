import { ethCache } from "./cache";
import { logger } from "./logger";

const API_BASE = "https://api.etherscan.io/v2/api";
const CHAIN_ID = 1;

const apiKey = process.env["ETHERSCAN_API_KEY"];
if (!apiKey) {
  throw new Error(
    "ETHERSCAN_API_KEY environment variable is required for blockchain queries.",
  );
}

// Etherscan free tier behaves like ~3 req/sec in practice.
// Use 400ms gap (=2.5 req/sec) to stay comfortably under the limit.
const MIN_INTERVAL_MS = 400;
let lastCallAt = 0;
const queue: Array<() => void> = [];
let draining = false;

function schedule(): Promise<void> {
  return new Promise((resolve) => {
    queue.push(resolve);
    if (!draining) drain();
  });
}

function drain(): void {
  draining = true;
  const next = () => {
    const job = queue.shift();
    if (!job) {
      draining = false;
      return;
    }
    const wait = Math.max(0, lastCallAt + MIN_INTERVAL_MS - Date.now());
    setTimeout(() => {
      lastCallAt = Date.now();
      job();
      next();
    }, wait);
  };
  next();
}

export class EtherscanError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

type EtherscanResponse<T> = {
  status: string;
  message: string;
  result: T;
};

async function call<T>(
  params: Record<string, string | number>,
  ttlMs = 30_000,
): Promise<T> {
  const search = new URLSearchParams({
    chainid: String(CHAIN_ID),
    apikey: apiKey!,
    ...Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, String(v)]),
    ),
  });
  const url = `${API_BASE}?${search.toString()}`;
  const cacheKey = url;

  return ethCache.wrap<T>(cacheKey, ttlMs, async () => {
    await schedule();
    const res = await fetch(url, { method: "GET" });
    if (!res.ok) {
      throw new EtherscanError(
        `Etherscan request failed: ${res.status} ${res.statusText}`,
      );
    }
    const data = (await res.json()) as EtherscanResponse<T>;

    // Etherscan returns status "0" for both errors AND "no records found".
    if (data.status === "0") {
      const msg = (data.message || "").toLowerCase();
      const resultStr =
        typeof data.result === "string" ? data.result.toLowerCase() : "";

      // Empty results — return empty array if expected, else fall through
      if (msg.includes("no transactions") || msg.includes("no records")) {
        return [] as unknown as T;
      }
      // Some endpoints return string "0" for empty balance; let caller parse
      if (resultStr.includes("invalid api key")) {
        throw new EtherscanError("Invalid Etherscan API key", 500);
      }
      if (resultStr.includes("rate limit") || msg.includes("rate limit")) {
        throw new EtherscanError(
          "Etherscan rate limit reached. Please retry in a moment.",
          429,
        );
      }
      // Fall through — return whatever result we got
      logger.warn(
        { params, message: data.message, result: data.result },
        "Etherscan returned status 0",
      );
    }
    return data.result;
  });
}

export type TxRecord = {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  gas: string;
  gasPrice: string;
  gasUsed: string;
  isError: string;
  txreceipt_status: string;
  input: string;
  contractAddress: string;
  functionName?: string;
  methodId?: string;
};

export type TokenTxRecord = {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  contractAddress: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
};

export async function getEthBalance(address: string): Promise<bigint> {
  const result = await call<string>(
    { module: "account", action: "balance", address, tag: "latest" },
    30_000,
  );
  try {
    return BigInt(result);
  } catch {
    return 0n;
  }
}

export async function getEthPriceUsd(): Promise<number> {
  const result = await call<{ ethusd: string }>(
    { module: "stats", action: "ethprice" },
    60_000,
  );
  const price = Number(result?.ethusd);
  return Number.isFinite(price) ? price : 0;
}

export async function getNormalTransactions(
  address: string,
  limit = 50,
): Promise<TxRecord[]> {
  const result = await call<TxRecord[] | string>(
    {
      module: "account",
      action: "txlist",
      address,
      startblock: 0,
      endblock: 99999999,
      page: 1,
      offset: limit,
      sort: "desc",
    },
    30_000,
  );
  return Array.isArray(result) ? result : [];
}

export async function getTokenTransfers(
  address: string,
  limit = 200,
): Promise<TokenTxRecord[]> {
  const result = await call<TokenTxRecord[] | string>(
    {
      module: "account",
      action: "tokentx",
      address,
      startblock: 0,
      endblock: 99999999,
      page: 1,
      offset: limit,
      sort: "desc",
    },
    30_000,
  );
  return Array.isArray(result) ? result : [];
}

type SourceCodeRecord = {
  SourceCode: string;
  ABI: string;
  ContractName: string;
  CompilerVersion: string;
  Proxy: string;
  Implementation: string;
};

const verificationCache = new Map<string, { verified: boolean; name: string }>();

export async function getContractInfo(
  address: string,
): Promise<{ verified: boolean; name: string }> {
  const key = address.toLowerCase();
  const cached = verificationCache.get(key);
  if (cached) return cached;

  try {
    const result = await call<SourceCodeRecord[]>(
      { module: "contract", action: "getsourcecode", address },
      24 * 60 * 60_000,
    );
    const record = Array.isArray(result) ? result[0] : undefined;
    const verified = Boolean(
      record?.SourceCode && record.SourceCode.length > 0,
    );
    const name = record?.ContractName || "";
    const info = { verified, name };
    verificationCache.set(key, info);
    return info;
  } catch (err) {
    logger.warn({ err, address }, "getContractInfo failed");
    return { verified: false, name: "" };
  }
}
