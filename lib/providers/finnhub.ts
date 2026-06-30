import type { ChartPoint, FinnhubCandleResponse } from "@/types/chart";

/**
 * Stock data provider.
 *
 * Primary:  Finnhub (if FINNHUB_API_KEY is set and valid)
 * Fallback: Yahoo Finance (no key required)
 */

const FINNHUB_BASE = "https://finnhub.io/api/v1";

// ── Timeframe helpers ────────────────────────────────────

function getTimeframeDays(timeframe: string): number {
  switch (timeframe) {
    case "5d":  return 10;
    case "1m":  return 40;
    case "6m":  return 200;
    case "preview": return 40;
    default:    return 40;
  }
}

function getYahooRange(timeframe: string): string {
  switch (timeframe) {
    case "5d":  return "5d";
    case "1m":  return "1mo";
    case "6m":  return "6mo";
    case "preview": return "1mo";
    default:    return "1mo";
  }
}

// ── Finnhub fetcher ──────────────────────────────────────

async function fetchFromFinnhub(
  symbol: string,
  timeframe: string
): Promise<ChartPoint[]> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) throw new Error("FINNHUB_API_KEY not set");

  const now = Math.floor(Date.now() / 1000);
  const daysBack = getTimeframeDays(timeframe);
  const from = now - daysBack * 24 * 60 * 60;

  const url =
    `${FINNHUB_BASE}/stock/candle` +
    `?symbol=${encodeURIComponent(symbol)}` +
    `&resolution=D` +
    `&from=${from}` +
    `&to=${now}`;

  console.log(`[finnhub] Fetching candles for ${symbol}`);

  const response = await fetch(url, {
    headers: { "X-Finnhub-Token": apiKey },
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`[finnhub] HTTP ${response.status}: ${body}`);
    throw new Error(`Finnhub HTTP ${response.status}`);
  }

  const data: FinnhubCandleResponse = await response.json();

  if (data.s === "no_data" || !data.c || data.c.length === 0) {
    throw new Error(`No Finnhub data for ${symbol}`);
  }

  console.log(`[finnhub] Got ${data.c.length} candles for ${symbol}`);

  return data.t.map((timestamp, index) => ({
    date: new Date(timestamp * 1000).toISOString().split("T")[0],
    value: data.c[index],
  })).reverse();
}

// ── Yahoo Finance fallback ───────────────────────────────

interface YahooChartResult {
  chart: {
    result: Array<{
      timestamp: number[];
      indicators: {
        quote: Array<{
          close: (number | null)[];
        }>;
      };
    }> | null;
    error: { description: string } | null;
  };
}

async function fetchFromYahoo(
  symbol: string,
  timeframe: string
): Promise<ChartPoint[]> {
  const range = getYahooRange(timeframe);
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
    `?range=${range}` +
    `&interval=1d` +
    `&includePrePost=false`;

  console.log(`[yahoo-fallback] Fetching ${symbol} range=${range}`);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(`[yahoo-fallback] HTTP ${response.status}: ${body}`);
    throw new Error(`Yahoo Finance HTTP ${response.status}`);
  }

  const data: YahooChartResult = await response.json();

  if (data.chart.error) {
    throw new Error(`Yahoo Finance: ${data.chart.error.description}`);
  }

  const result = data.chart.result?.[0];
  if (!result || !result.timestamp || result.timestamp.length === 0) {
    throw new Error(`No Yahoo Finance data for ${symbol}`);
  }

  const timestamps = result.timestamp;
  const closes = result.indicators.quote[0].close;

  console.log(`[yahoo-fallback] Got ${timestamps.length} data points for ${symbol}`);

  const points: ChartPoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const closeVal = closes[i];
    if (closeVal !== null && closeVal !== undefined) {
      points.push({
        date: new Date(timestamps[i] * 1000).toISOString().split("T")[0],
        value: closeVal,
      });
    }
  }

  // Return newest-first
  return points.reverse();
}

// ── Main export: Finnhub with Yahoo fallback ─────────────

export async function fetchStockData(
  symbol: string,
  timeframe: string
): Promise<ChartPoint[]> {
  // Try Finnhub first
  try {
    return await fetchFromFinnhub(symbol, timeframe);
  } catch (finnhubError) {
    const msg = finnhubError instanceof Error ? finnhubError.message : String(finnhubError);
    console.warn(`[stock] Finnhub failed: ${msg} — falling back to Yahoo Finance`);
  }

  // Fallback to Yahoo Finance
  try {
    return await fetchFromYahoo(symbol, timeframe);
  } catch (yahooError) {
    const msg = yahooError instanceof Error ? yahooError.message : String(yahooError);
    console.error(`[stock] Yahoo Finance also failed: ${msg}`);
    throw new Error(`Failed to fetch stock data for ${symbol}. Both Finnhub and Yahoo Finance failed.`);
  }
}
