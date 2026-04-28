import {
  EtherscanError,
  getContractInfo,
  getEthBalance,
  getEthPriceUsd,
  getNormalTransactions,
  getTokenTransfers,
  type TokenTxRecord,
  type TxRecord,
} from "./etherscan";
import { findProtocolByContract } from "./protocols";

const WEI = 10n ** 18n;

export type WalletOverviewData = {
  address: string;
  ethBalance: string;
  ethBalanceUsd: number;
  ethPriceUsd: number;
  totalValueUsd: number;
  tokenCount: number;
  transactionCount: number;
  contractInteractionCount: number;
  firstActivityAt: string | null;
  lastActivityAt: string | null;
};

export type TokenHoldingData = {
  contractAddress: string;
  symbol: string;
  name: string;
  decimals: number;
  balance: string;
  rawBalance: string;
  riskLevel: "safe" | "caution" | "high";
  riskReason: string;
  verified: boolean;
};

export type WalletTransactionData = {
  hash: string;
  blockNumber: number;
  timestamp: string;
  from: string;
  to: string;
  value: string;
  gasUsed: string;
  gasPriceGwei: string;
  method: string;
  direction: "in" | "out" | "self";
  status: "success" | "failed";
  isContract: boolean;
};

export type ContractInteractionData = {
  address: string;
  name: string;
  verified: boolean;
  protocol: string | null;
  category: string | null;
  interactionCount: number;
  firstInteractionAt: string;
  lastInteractionAt: string;
  riskLevel: "safe" | "caution" | "high";
  riskReason: string;
};

function formatUnits(raw: bigint, decimals: number): string {
  if (decimals <= 0) return raw.toString();
  const divisor = 10n ** BigInt(decimals);
  const whole = raw / divisor;
  const frac = (raw < 0n ? -raw : raw) % divisor;
  if (frac === 0n) return whole.toString();
  const fracStr = frac.toString().padStart(decimals, "0").replace(/0+$/, "");
  return fracStr ? `${whole.toString()}.${fracStr}` : whole.toString();
}

function isoFromUnix(secondsStr: string): string {
  const n = Number(secondsStr);
  if (!Number.isFinite(n) || n <= 0) return new Date(0).toISOString();
  return new Date(n * 1000).toISOString();
}

function safeBigInt(s: string): bigint {
  try {
    return BigInt(s);
  } catch {
    return 0n;
  }
}

function classifyToken(
  symbol: string,
  name: string,
  contractAddress: string,
  verified: boolean,
  transferCount: number,
): { riskLevel: "safe" | "caution" | "high"; riskReason: string } {
  const blue = new Set(
    [
      "ETH",
      "WETH",
      "USDC",
      "USDT",
      "DAI",
      "WBTC",
      "STETH",
      "RETH",
      "CBETH",
      "FRAX",
      "LINK",
      "UNI",
      "AAVE",
      "MKR",
      "COMP",
      "CRV",
      "LDO",
      "ENS",
      "MATIC",
      "USDE",
      "SUSDE",
    ].map((s) => s.toUpperCase()),
  );
  const sym = symbol.toUpperCase();
  const haystack = `${symbol} ${name}`.toLowerCase();

  // High-risk signals: scam-y names commonly used by airdrop honeypots
  const scamSignals = [
    "visit",
    "claim",
    "http",
    "https://",
    ".io",
    ".com",
    ".net",
    "rewards",
    "airdrop",
    "$ ",
    "free",
  ];
  if (scamSignals.some((s) => haystack.includes(s))) {
    return {
      riskLevel: "high",
      riskReason: "Token name contains airdrop / promotional pattern.",
    };
  }
  if (!verified) {
    return {
      riskLevel: "high",
      riskReason: "Token contract is not verified on Etherscan.",
    };
  }
  if (blue.has(sym)) {
    return {
      riskLevel: "safe",
      riskReason: "Recognized blue-chip asset.",
    };
  }
  if (transferCount < 2) {
    return {
      riskLevel: "caution",
      riskReason:
        "Very low transfer activity for this wallet — verify origin before trusting.",
    };
  }
  // Long random-looking symbol
  if (sym.length > 11) {
    return {
      riskLevel: "caution",
      riskReason: "Unusually long token symbol — uncommon for legitimate assets.",
    };
  }
  void contractAddress;
  return {
    riskLevel: "caution",
    riskReason: "Verified contract but not on the blue-chip list.",
  };
}

export type WalletData = {
  address: string;
  overview: WalletOverviewData;
  tokens: TokenHoldingData[];
  transactions: WalletTransactionData[];
  contracts: ContractInteractionData[];
};

const walletCache = new Map<string, { data: WalletData; expiresAt: number }>();
const WALLET_TTL_MS = 30_000;

export async function loadWalletData(rawAddress: string): Promise<WalletData> {
  const address = rawAddress.toLowerCase();
  const cached = walletCache.get(address);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  let ethBalance = 0n;
  let ethPrice = 0;
  let txs: TxRecord[] = [];
  let tokenTxs: TokenTxRecord[] = [];

  try {
    const [bal, price, t, tt] = await Promise.all([
      getEthBalance(address),
      getEthPriceUsd(),
      getNormalTransactions(address, 50),
      getTokenTransfers(address, 250),
    ]);
    ethBalance = bal;
    ethPrice = price;
    txs = t;
    tokenTxs = tt;
  } catch (err) {
    if (err instanceof EtherscanError) throw err;
    throw err;
  }

  // Compute net token balances from transfer history
  const tokenAgg = new Map<
    string,
    {
      symbol: string;
      name: string;
      decimals: number;
      balance: bigint;
      transferCount: number;
    }
  >();

  for (const tx of tokenTxs) {
    const contract = tx.contractAddress.toLowerCase();
    const decimals = Number(tx.tokenDecimal);
    const value = safeBigInt(tx.value);
    const isIn = tx.to.toLowerCase() === address;
    const isOut = tx.from.toLowerCase() === address;
    const delta = isIn && !isOut ? value : isOut && !isIn ? -value : 0n;

    const existing = tokenAgg.get(contract);
    if (existing) {
      existing.balance += delta;
      existing.transferCount += 1;
    } else {
      tokenAgg.set(contract, {
        symbol: tx.tokenSymbol || "?",
        name: tx.tokenName || "Unknown Token",
        decimals: Number.isFinite(decimals) ? decimals : 18,
        balance: delta,
        transferCount: 1,
      });
    }
  }

  // Resolve verification status for token contracts (top 20 by activity to limit calls)
  const sortedTokenContracts = [...tokenAgg.entries()]
    .filter(([, v]) => v.balance > 0n)
    .sort((a, b) => b[1].transferCount - a[1].transferCount)
    .slice(0, 15);

  const tokenVerifications = await Promise.all(
    sortedTokenContracts.map(async ([addr]) => ({
      addr,
      info: await getContractInfo(addr),
    })),
  );
  const verifyMap = new Map(
    tokenVerifications.map((v) => [v.addr, v.info]),
  );

  const tokens: TokenHoldingData[] = sortedTokenContracts.map(([addr, t]) => {
    const verified = verifyMap.get(addr)?.verified ?? false;
    const risk = classifyToken(
      t.symbol,
      t.name,
      addr,
      verified,
      t.transferCount,
    );
    return {
      contractAddress: addr,
      symbol: t.symbol,
      name: t.name,
      decimals: t.decimals,
      balance: formatUnits(t.balance, t.decimals),
      rawBalance: t.balance.toString(),
      riskLevel: risk.riskLevel,
      riskReason: risk.riskReason,
      verified,
    };
  });

  // Build contract interaction summary from normal txs (txs whose `to` is a contract)
  const contractAgg = new Map<
    string,
    {
      count: number;
      first: number;
      last: number;
    }
  >();

  for (const tx of txs) {
    const to = (tx.to || "").toLowerCase();
    if (!to) continue;
    if (to === address) continue;
    // Heuristic: a tx with non-empty input data targets a contract
    const isContract = tx.input && tx.input !== "0x" && tx.input.length > 2;
    if (!isContract) continue;
    const ts = Number(tx.timeStamp) * 1000;
    const existing = contractAgg.get(to);
    if (existing) {
      existing.count += 1;
      existing.first = Math.min(existing.first, ts);
      existing.last = Math.max(existing.last, ts);
    } else {
      contractAgg.set(to, { count: 1, first: ts, last: ts });
    }
  }

  // Resolve contract verification (top 20)
  const sortedContracts = [...contractAgg.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12);

  const contractInfos = await Promise.all(
    sortedContracts.map(async ([addr]) => ({
      addr,
      info: await getContractInfo(addr),
    })),
  );
  const contractInfoMap = new Map(contractInfos.map((v) => [v.addr, v.info]));

  const contracts: ContractInteractionData[] = sortedContracts.map(
    ([addr, agg]) => {
      const info = contractInfoMap.get(addr);
      const verified = info?.verified ?? false;
      const protocol = findProtocolByContract(addr);

      let riskLevel: "safe" | "caution" | "high";
      let riskReason: string;
      if (protocol) {
        if (
          protocol.safetyLabel === "audited" ||
          protocol.safetyLabel === "established"
        ) {
          riskLevel = "safe";
          riskReason = `Recognized ${protocol.safetyLabel} protocol: ${protocol.name}.`;
        } else if (protocol.safetyLabel === "emerging") {
          riskLevel = "caution";
          riskReason = `Emerging protocol — ${protocol.name} is newer or has unproven design.`;
        } else {
          riskLevel = "high";
          riskReason = `${protocol.name} is flagged as risky.`;
        }
      } else if (!verified) {
        riskLevel = "high";
        riskReason = "Unverified contract source code — proceed with caution.";
      } else {
        riskLevel = "caution";
        riskReason =
          "Verified contract but not on the curated safety registry.";
      }

      return {
        address: addr,
        name: protocol?.name || info?.name || "Unknown Contract",
        verified,
        protocol: protocol?.name ?? null,
        category: protocol?.category ?? null,
        interactionCount: agg.count,
        firstInteractionAt: new Date(agg.first).toISOString(),
        lastInteractionAt: new Date(agg.last).toISOString(),
        riskLevel,
        riskReason,
      };
    },
  );

  // Build transactions list (top 25 most recent for display)
  const transactions: WalletTransactionData[] = txs.slice(0, 25).map((tx) => {
    const from = (tx.from || "").toLowerCase();
    const to = (tx.to || "").toLowerCase();
    const direction: "in" | "out" | "self" =
      from === address && to === address
        ? "self"
        : to === address
          ? "in"
          : "out";
    const valueWei = safeBigInt(tx.value);
    const gasPriceGwei = formatUnits(safeBigInt(tx.gasPrice), 9);
    const method =
      tx.functionName?.split("(")[0] ||
      (tx.input && tx.input !== "0x" ? "Contract Call" : "Transfer");
    return {
      hash: tx.hash,
      blockNumber: Number(tx.blockNumber),
      timestamp: isoFromUnix(tx.timeStamp),
      from: tx.from,
      to: tx.to,
      value: formatUnits(valueWei, 18),
      gasUsed: tx.gasUsed,
      gasPriceGwei,
      method,
      direction,
      status: tx.txreceipt_status === "1" ? "success" : "failed",
      isContract: Boolean(tx.input && tx.input !== "0x"),
    };
  });

  // Activity timestamps
  const allTimes = [
    ...txs.map((t) => Number(t.timeStamp)),
    ...tokenTxs.map((t) => Number(t.timeStamp)),
  ].filter((n) => Number.isFinite(n) && n > 0);
  const firstActivity =
    allTimes.length > 0
      ? new Date(Math.min(...allTimes) * 1000).toISOString()
      : null;
  const lastActivity =
    allTimes.length > 0
      ? new Date(Math.max(...allTimes) * 1000).toISOString()
      : null;

  const ethBalanceFormatted = Number(ethBalance) / Number(WEI);
  const ethBalanceUsd = ethBalanceFormatted * ethPrice;

  const overview: WalletOverviewData = {
    address,
    ethBalance: formatUnits(ethBalance, 18),
    ethBalanceUsd,
    ethPriceUsd: ethPrice,
    totalValueUsd: ethBalanceUsd, // token USD pricing is out of scope for free tier
    tokenCount: tokens.length,
    transactionCount: txs.length,
    contractInteractionCount: contracts.length,
    firstActivityAt: firstActivity,
    lastActivityAt: lastActivity,
  };

  const data: WalletData = {
    address,
    overview,
    tokens,
    transactions,
    contracts,
  };
  walletCache.set(address, { data, expiresAt: Date.now() + WALLET_TTL_MS });
  return data;
}
