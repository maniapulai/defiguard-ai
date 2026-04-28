import { Router, type IRouter } from "express";
import {
  GetWalletOverviewParams,
  GetWalletOverviewResponse,
  GetWalletTokensParams,
  GetWalletTokensResponse,
  GetWalletTransactionsParams,
  GetWalletTransactionsResponse,
  GetWalletContractInteractionsParams,
  GetWalletContractInteractionsResponse,
  GetWalletRiskParams,
  GetWalletRiskResponse,
  GenerateWalletInsightsParams,
  GenerateWalletInsightsResponse,
} from "@workspace/api-zod";
import { loadWalletData } from "../lib/wallet";
import { computeRisk } from "../lib/risk";
import { EtherscanError } from "../lib/etherscan";
import { openai } from "../lib/openai";

const router: IRouter = Router();

function handleError(
  err: unknown,
  res: import("express").Response,
  log: import("pino").Logger,
): void {
  if (err instanceof EtherscanError) {
    log.warn({ err: err.message }, "Etherscan error");
    res.status(err.status).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : "Unexpected error";
  log.error({ err }, "Wallet route failure");
  res.status(500).json({ error: message });
}

router.get("/wallet/:address/overview", async (req, res): Promise<void> => {
  const params = GetWalletOverviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid wallet address" });
    return;
  }
  try {
    const data = await loadWalletData(params.data.address);
    res.json(GetWalletOverviewResponse.parse(data.overview));
  } catch (err) {
    handleError(err, res, req.log);
  }
});

router.get("/wallet/:address/tokens", async (req, res): Promise<void> => {
  const params = GetWalletTokensParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid wallet address" });
    return;
  }
  try {
    const data = await loadWalletData(params.data.address);
    res.json(GetWalletTokensResponse.parse(data.tokens));
  } catch (err) {
    handleError(err, res, req.log);
  }
});

router.get(
  "/wallet/:address/transactions",
  async (req, res): Promise<void> => {
    const params = GetWalletTransactionsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid wallet address" });
      return;
    }
    try {
      const data = await loadWalletData(params.data.address);
      res.json(GetWalletTransactionsResponse.parse(data.transactions));
    } catch (err) {
      handleError(err, res, req.log);
    }
  },
);

router.get(
  "/wallet/:address/contracts",
  async (req, res): Promise<void> => {
    const params = GetWalletContractInteractionsParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid wallet address" });
      return;
    }
    try {
      const data = await loadWalletData(params.data.address);
      res.json(GetWalletContractInteractionsResponse.parse(data.contracts));
    } catch (err) {
      handleError(err, res, req.log);
    }
  },
);

router.get("/wallet/:address/risk", async (req, res): Promise<void> => {
  const params = GetWalletRiskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid wallet address" });
    return;
  }
  try {
    const data = await loadWalletData(params.data.address);
    const report = computeRisk(data);
    res.json(GetWalletRiskResponse.parse(report));
  } catch (err) {
    handleError(err, res, req.log);
  }
});

router.post("/wallet/:address/insights", async (req, res): Promise<void> => {
  const params = GenerateWalletInsightsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid wallet address" });
    return;
  }
  try {
    const data = await loadWalletData(params.data.address);
    const risk = computeRisk(data);

    const summaryPayload = {
      address: data.address,
      ethBalance: data.overview.ethBalance,
      ethBalanceUsd: Math.round(data.overview.ethBalanceUsd * 100) / 100,
      transactionCount: data.overview.transactionCount,
      contractInteractionCount: data.overview.contractInteractionCount,
      tokenCount: data.overview.tokenCount,
      firstActivityAt: data.overview.firstActivityAt,
      lastActivityAt: data.overview.lastActivityAt,
      riskScore: risk.score,
      riskGrade: risk.grade,
      riskFactors: risk.factors.map((f: (typeof risk.factors)[number]) => ({
        label: f.label,
        score: f.score,
        description: f.description,
      })),
      topTokens: data.tokens.slice(0, 8).map((t) => ({
        symbol: t.symbol,
        name: t.name,
        balance: t.balance,
        risk: t.riskLevel,
      })),
      topContracts: data.contracts.slice(0, 8).map((c) => ({
        name: c.name,
        protocol: c.protocol,
        verified: c.verified,
        interactionCount: c.interactionCount,
        risk: c.riskLevel,
      })),
      alerts: risk.alerts.map((a: (typeof risk.alerts)[number]) => ({
        severity: a.severity,
        title: a.title,
        description: a.description,
      })),
    };

    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      max_completion_tokens: 4000,
      messages: [
        {
          role: "system",
          content:
            "You are DeFiGuard AI, an on-chain risk analyst. Given structured wallet telemetry, return STRICT JSON with this shape: " +
            '{"summary": string, "riskExplanation": string, "behaviorPatterns": string[], "safetySuggestions": string[]}. ' +
            "Be specific, cite numbers from the data, avoid generic platitudes, and never include URLs unless clearly safe. " +
            "Keep summary <= 3 sentences, riskExplanation 4-6 sentences, behaviorPatterns 3-5 bullets, safetySuggestions 3-5 bullets. " +
            "Output JSON only — no prose, no markdown fences.",
        },
        {
          role: "user",
          content: JSON.stringify(summaryPayload),
        },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    let parsed: {
      summary?: string;
      riskExplanation?: string;
      behaviorPatterns?: string[];
      safetySuggestions?: string[];
    } = {};
    try {
      parsed = JSON.parse(raw);
    } catch (parseErr) {
      req.log.warn({ parseErr, raw }, "Failed to parse OpenAI response");
    }

    const insights = {
      address: data.address,
      summary:
        parsed.summary ??
        "Risk summary could not be generated. Please retry shortly.",
      riskExplanation:
        parsed.riskExplanation ??
        "Detailed explanation unavailable for this analysis.",
      behaviorPatterns: Array.isArray(parsed.behaviorPatterns)
        ? parsed.behaviorPatterns.slice(0, 6)
        : [],
      safetySuggestions: Array.isArray(parsed.safetySuggestions)
        ? parsed.safetySuggestions.slice(0, 6)
        : [],
      generatedAt: new Date().toISOString(),
    };

    res.json(GenerateWalletInsightsResponse.parse(insights));
  } catch (err) {
    handleError(err, res, req.log);
  }
});

export default router;
