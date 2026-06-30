import type { ChartPoint, CoinGeckoMarketChart } from "@/types/chart";

/**
 * CoinGecko provider — fetches crypto market chart data.
 * API: https://docs.coingecko.com/v3.0.1/reference/coins-id-market-chart
 *
 * CoinGecko uses coin IDs (not ticker symbols) for the endpoint,
 * so we need a mapping from common symbols to CoinGecko IDs.
 */

const COINGECKO_BASE = "https://api.coingecko.com/api/v3";

/** Map common crypto symbols to CoinGecko coin IDs */
const SYMBOL_TO_ID: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  DOGE: "dogecoin",
  BNB: "binancecoin",
  XRP: "ripple",
  ADA: "cardano",
  DOT: "polkadot",
  AVAX: "avalanche-2",
  MATIC: "matic-network",
  LINK: "chainlink",
  SHIB: "shiba-inu",
};

/** Map timeframe to CoinGecko `days` parameter */
function getTimeframeDays(timeframe: string): number {
  switch (timeframe) {
    case "5d":
      return 5;
    case "1m":
      return 30;
    case "6m":
      return 180;
    case "preview":
      return 30;
    default:
      return 30;
  }
}

export async function fetchCryptoData(
  symbol: string,
  timeframe: string
): Promise<ChartPoint[]> {
  const coinId = SYMBOL_TO_ID[symbol.toUpperCase()];
  if (!coinId) {
    throw new Error(`Unknown crypto symbol: ${symbol}. Supported: ${Object.keys(SYMBOL_TO_ID).join(", ")}`);
  }

  const days = getTimeframeDays(timeframe);

  // Build URL — CoinGecko free tier doesn't require API key for this endpoint
  // But if key is available, use the pro endpoint for better rate limits
  const apiKey = process.env.COINGECKO_API_KEY;
  
  let url: string;
  const headers: Record<string, string> = {};

  if (apiKey) {
    // Use demo/pro API with key
    url =
      `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart` +
      `?vs_currency=usd` +
      `&days=${days}` +
      `&interval=daily`;
    headers["x-cg-demo-api-key"] = apiKey;
  } else {
    url =
      `${COINGECKO_BASE}/coins/${coinId}/market_chart` +
      `?vs_currency=usd` +
      `&days=${days}` +
      `&interval=daily`;
  }

  console.log(`[coingecko] Fetching: ${coinId}, days=${days}`);

  const response = await fetch(url, { headers });

  if (response.status === 429) {
    throw new Error("CoinGecko rate limit reached. Please wait a moment.");
  }

  if (!response.ok) {
    throw new Error(`CoinGecko returned HTTP ${response.status}`);
  }

  const data: CoinGeckoMarketChart = await response.json();

  if (!data.prices || data.prices.length === 0) {
    throw new Error(`No crypto data found for: ${symbol}`);
  }

  console.log(`[coingecko] Got ${data.prices.length} data points for ${symbol}`);

  // Convert [timestamp, price] pairs to ChartPoint[]
  // CoinGecko returns oldest-first, we want newest-first
  const points: ChartPoint[] = data.prices.map(([timestamp, price]) => ({
    date: new Date(timestamp).toISOString().split("T")[0],
    value: price,
  }));

  return points.reverse();
}
