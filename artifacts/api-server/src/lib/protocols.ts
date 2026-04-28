import { ListProtocolsResponseItem } from "@workspace/api-zod";

export type Protocol = ReturnType<typeof ListProtocolsResponseItem.parse>;

export const KNOWN_PROTOCOLS: Protocol[] = [
  {
    slug: "uniswap-v3",
    name: "Uniswap V3",
    category: "DEX",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: 4_200_000_000,
    website: "https://uniswap.org",
    description:
      "Concentrated-liquidity AMM. Multiple top-tier audits, battle-tested for years.",
    contractAddress: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
  },
  {
    slug: "uniswap-v2",
    name: "Uniswap V2",
    category: "DEX",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 1_800_000_000,
    website: "https://uniswap.org",
    description:
      "Original constant-product AMM router. Extremely battle-tested but eclipsed by V3.",
    contractAddress: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
  },
  {
    slug: "aave-v3",
    name: "Aave V3",
    category: "Lending",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: 12_500_000_000,
    website: "https://aave.com",
    description:
      "Largest non-custodial lending market. Multiple audits, formal verification, mature governance.",
    contractAddress: "0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2",
  },
  {
    slug: "compound-v3",
    name: "Compound V3",
    category: "Lending",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: 2_300_000_000,
    website: "https://compound.finance",
    description:
      "Single-borrow-asset lending pools (Comet). OpenZeppelin and ChainSecurity audits.",
    contractAddress: "0xc3d688B66703497DAA19211EEdff47f25384cdc3",
  },
  {
    slug: "lido",
    name: "Lido stETH",
    category: "Liquid Staking",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: 35_000_000_000,
    website: "https://lido.fi",
    description:
      "Largest liquid-staking provider. Multiple audits; node-operator concentration is a known governance risk.",
    contractAddress: "0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84",
  },
  {
    slug: "rocket-pool",
    name: "Rocket Pool rETH",
    category: "Liquid Staking",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: 3_200_000_000,
    website: "https://rocketpool.net",
    description:
      "Permissionless ETH staking. Decentralized node operator set, multiple audits.",
    contractAddress: "0xae78736Cd615f374D3085123A210448E74Fc6393",
  },
  {
    slug: "makerdao",
    name: "MakerDAO (DAI)",
    category: "Stablecoin",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 8_700_000_000,
    website: "https://makerdao.com",
    description:
      "Issuer of DAI. Long operational history; DAI partly backed by centralized USDC, monitor RWA exposure.",
    contractAddress: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
  },
  {
    slug: "curve",
    name: "Curve Finance",
    category: "DEX",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 2_100_000_000,
    website: "https://curve.fi",
    description:
      "Stable-asset AMM. Suffered Vyper compiler exploit in 2023 — pools have been remediated.",
    contractAddress: "0x99a58482BD75cbab83b27EC03CA68fF489b5788f",
  },
  {
    slug: "balancer",
    name: "Balancer V2",
    category: "DEX",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 900_000_000,
    website: "https://balancer.fi",
    description:
      "Generalized weighted/stable pools. Mature codebase; rate-provider exploit in 2023 affected select pools.",
    contractAddress: "0xBA12222222228d8Ba445958a75a0704d566BF2C8",
  },
  {
    slug: "1inch",
    name: "1inch Aggregator",
    category: "DEX Aggregator",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 80_000_000,
    website: "https://1inch.io",
    description:
      "Routes swaps across DEXes for best execution. Audited; risk surface is the underlying DEXes it routes to.",
    contractAddress: "0x1111111254EEB25477B68fb85Ed929f73A960582",
  },
  {
    slug: "ens",
    name: "Ethereum Name Service",
    category: "Identity",
    chain: "Ethereum",
    safetyLabel: "audited",
    tvlUsd: null,
    website: "https://ens.domains",
    description:
      "Decentralized naming for Ethereum. Mature, audited contracts and resolver system.",
    contractAddress: "0x57f1887a8BF19b14fC0dF6Fd9B2acc9Af147eA85",
  },
  {
    slug: "eigenlayer",
    name: "EigenLayer",
    category: "Restaking",
    chain: "Ethereum",
    safetyLabel: "emerging",
    tvlUsd: 14_000_000_000,
    website: "https://eigenlayer.xyz",
    description:
      "Restaking primitive — emerging design space. Audited but adds slashing exposure on top of staking.",
    contractAddress: "0x858646372CC42E1A627fcE94aa7A7033e7CF075A",
  },
  {
    slug: "pendle",
    name: "Pendle",
    category: "Yield",
    chain: "Ethereum",
    safetyLabel: "emerging",
    tvlUsd: 4_500_000_000,
    website: "https://pendle.finance",
    description:
      "Yield tokenization. Audited and growing fast; complex math means treat positions as advanced users.",
    contractAddress: "0x808507121B80c02388fAd14726482e061B8da827",
  },
  {
    slug: "ethena",
    name: "Ethena USDe",
    category: "Synthetic Stablecoin",
    chain: "Ethereum",
    safetyLabel: "emerging",
    tvlUsd: 5_900_000_000,
    website: "https://ethena.fi",
    description:
      "Delta-neutral synthetic dollar. New design — perpetual funding regime risk; audited but unproven across cycles.",
    contractAddress: "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3",
  },
  {
    slug: "convex",
    name: "Convex Finance",
    category: "Yield",
    chain: "Ethereum",
    safetyLabel: "established",
    tvlUsd: 1_100_000_000,
    website: "https://convexfinance.com",
    description:
      "CRV boosting layer on top of Curve. Inherits Curve's risk surface plus boosting wrapper.",
    contractAddress: "0xF403C135812408BFbE8713b5A23a04b3D48AAE31",
  },
];

export function findProtocolByContract(
  address: string,
): Protocol | undefined {
  const lower = address.toLowerCase();
  return KNOWN_PROTOCOLS.find(
    (p) => p.contractAddress?.toLowerCase() === lower,
  );
}
