import { randomUUID } from "node:crypto";
import type {
  ContractInteractionData,
  TokenHoldingData,
  WalletData,
} from "./wallet";

export type RiskFactorData = {
  key: string;
  label: string;
  score: number;
  weight: number;
  description: string;
};

export type RiskAlertData = {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  source: string;
  createdAt: string;
};

export type RiskReportData = {
  address: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  verdict: string;
  factors: RiskFactorData[];
  breakdown: {
    highRiskTokens: TokenHoldingData[];
    suspiciousContracts: ContractInteractionData[];
    safeAssets: TokenHoldingData[];
  };
  alerts: RiskAlertData[];
};

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function gradeFor(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

export function computeRisk(wallet: WalletData): RiskReportData {
  const { tokens, contracts, transactions, address } = wallet;

  // Factor 1 — Contract trust: ratio of safe contract interactions
  const totalContracts = contracts.length;
  const safeContracts = contracts.filter((c) => c.riskLevel === "safe").length;
  const cautionContracts = contracts.filter(
    (c) => c.riskLevel === "caution",
  ).length;
  const riskyContracts = contracts.filter((c) => c.riskLevel === "high").length;
  const contractScore =
    totalContracts === 0
      ? 80 // no interactions = neutral-positive
      : clamp(
          (safeContracts * 100 + cautionContracts * 55) / totalContracts -
            riskyContracts * 8,
        );

  // Factor 2 — Token quality
  const totalTokens = tokens.length;
  const safeTokens = tokens.filter((t) => t.riskLevel === "safe").length;
  const cautionTokens = tokens.filter((t) => t.riskLevel === "caution").length;
  const riskyTokens = tokens.filter((t) => t.riskLevel === "high").length;
  const tokenScore =
    totalTokens === 0
      ? 75
      : clamp(
          (safeTokens * 100 + cautionTokens * 55) / totalTokens -
            riskyTokens * 6,
        );

  // Factor 3 — Diversity (a healthy portfolio has 3-12 tokens; extremes are riskier)
  let diversityScore: number;
  if (totalTokens === 0) diversityScore = 60;
  else if (totalTokens >= 3 && totalTokens <= 12) diversityScore = 90;
  else if (totalTokens < 3) diversityScore = 55 + totalTokens * 8;
  else diversityScore = clamp(95 - (totalTokens - 12) * 3);

  // Factor 4 — Activity pattern: failed-tx ratio
  const failed = transactions.filter((t) => t.status === "failed").length;
  const failedRatio =
    transactions.length > 0 ? failed / transactions.length : 0;
  const activityScore = clamp(95 - failedRatio * 200);

  // Factor 5 — Unverified-contract exposure
  const unverifiedContractCount = contracts.filter((c) => !c.verified).length;
  const unverifiedRatio =
    totalContracts > 0 ? unverifiedContractCount / totalContracts : 0;
  const verificationScore = clamp(100 - unverifiedRatio * 70);

  const factors = [
    {
      key: "contracts",
      label: "Contract Trust",
      score: Math.round(contractScore),
      weight: 0.3,
      description: `${safeContracts} safe, ${cautionContracts} caution, ${riskyContracts} risky out of ${totalContracts} contract interactions analyzed.`,
    },
    {
      key: "tokens",
      label: "Token Quality",
      score: Math.round(tokenScore),
      weight: 0.25,
      description: `${safeTokens} blue-chip, ${cautionTokens} caution, ${riskyTokens} flagged tokens out of ${totalTokens} holdings.`,
    },
    {
      key: "diversity",
      label: "Portfolio Diversity",
      score: Math.round(diversityScore),
      weight: 0.15,
      description:
        totalTokens === 0
          ? "No ERC-20 holdings detected — diversity cannot be measured."
          : `Holding ${totalTokens} distinct tokens. Healthy range is 3-12.`,
    },
    {
      key: "activity",
      label: "Transaction Patterns",
      score: Math.round(activityScore),
      weight: 0.15,
      description: `${failed} failed of ${transactions.length} recent transactions (${Math.round(
        failedRatio * 100,
      )}% failure rate).`,
    },
    {
      key: "verification",
      label: "Contract Verification",
      score: Math.round(verificationScore),
      weight: 0.15,
      description: `${unverifiedContractCount} of ${totalContracts} interacted contracts have unverified source code.`,
    },
  ];

  const overall =
    factors.reduce((sum, f) => sum + f.score * f.weight, 0) /
    factors.reduce((sum, f) => sum + f.weight, 0);
  const score = Math.round(overall);
  const grade = gradeFor(score);

  let verdict: string;
  if (score >= 85)
    verdict =
      "Low risk profile. Holdings concentrate in recognized assets and audited protocols.";
  else if (score >= 70)
    verdict =
      "Moderate risk. Some caution-grade exposure but no major red flags.";
  else if (score >= 55)
    verdict =
      "Elevated risk. Several positions require closer review before further activity.";
  else if (score >= 40)
    verdict =
      "High risk. Significant exposure to unverified contracts or low-quality tokens.";
  else
    verdict =
      "Critical risk. Wallet shows strong signals of scam exposure or hostile activity.";

  // Alerts
  const alerts: RiskReportData["alerts"] = [];
  if (riskyTokens > 0) {
    alerts.push({
      id: randomUUID(),
      severity: riskyTokens >= 3 ? "critical" : "high",
      title: `${riskyTokens} high-risk token${riskyTokens > 1 ? "s" : ""} detected`,
      description: `Includes possible airdrop scams or unverified token contracts. Avoid interacting with their contracts.`,
      source: "Token classifier",
      createdAt: new Date().toISOString(),
    });
  }
  if (riskyContracts > 0) {
    alerts.push({
      id: randomUUID(),
      severity: "high",
      title: `${riskyContracts} suspicious contract interaction${riskyContracts > 1 ? "s" : ""}`,
      description: `Wallet has called unverified or unflagged contracts. Review before granting more allowances.`,
      source: "Contract analyzer",
      createdAt: new Date().toISOString(),
    });
  }
  const recentFailed = transactions
    .slice(0, 10)
    .filter((t) => t.status === "failed").length;
  if (recentFailed >= 2) {
    alerts.push({
      id: randomUUID(),
      severity: "medium",
      title: `${recentFailed} recent failed transactions`,
      description: `Multiple recent reverts may indicate front-running, malicious approvals, or broken integrations.`,
      source: "Transaction monitor",
      createdAt: new Date().toISOString(),
    });
  }
  if (unverifiedContractCount > totalContracts * 0.4 && totalContracts > 0) {
    alerts.push({
      id: randomUUID(),
      severity: "medium",
      title: "High share of unverified contracts",
      description: `Over 40% of contracts this wallet interacted with have no verified source code on Etherscan.`,
      source: "Verification audit",
      createdAt: new Date().toISOString(),
    });
  }
  if (alerts.length === 0) {
    alerts.push({
      id: randomUUID(),
      severity: "low",
      title: "No active alerts",
      description: "Recent activity shows no red flags from automated checks.",
      source: "DeFiGuard",
      createdAt: new Date().toISOString(),
    });
  }

  return {
    address,
    score,
    grade,
    verdict,
    factors,
    breakdown: {
      highRiskTokens: tokens.filter((t) => t.riskLevel === "high"),
      suspiciousContracts: contracts.filter((c) => c.riskLevel === "high"),
      safeAssets: tokens.filter((t) => t.riskLevel === "safe"),
    },
    alerts,
  };
}
