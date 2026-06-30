import type { ChartPoint, FrankfurterTimeSeries } from "@/types/chart";

/**
 * Frankfurter provider — fetches forex/currency pair data.
 * API: https://www.frankfurter.app/docs/
 *
 * Free, no API key required.
 * Uses the time series endpoint: /from_date..to_date?from=BASE&to=TARGET
 *
 * Currency pairs like "USD/IDR" are split into from=USD, to=IDR.
 */

const FRANKFURTER_BASE = "https://api.frankfurter.app";

/** Map timeframe to number of calendar days to look back */
function getTimeframeDays(timeframe: string): number {
  switch (timeframe) {
    case "5d":
      return 7; // 7 calendar days to get ~5 business days
    case "1m":
      return 35;
    case "6m":
      return 190;
    case "preview":
      return 35;
    default:
      return 35;
  }
}

/** Format a Date as YYYY-MM-DD */
function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export async function fetchCurrencyData(
  pair: string,
  timeframe: string
): Promise<ChartPoint[]> {
  // Split "USD/IDR" → from=USD, to=IDR
  const parts = pair.split("/");
  if (parts.length !== 2) {
    throw new Error(`Invalid currency pair format: ${pair}. Expected format: USD/IDR`);
  }

  const [fromCurrency, toCurrency] = parts;
  const daysBack = getTimeframeDays(timeframe);

  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - daysBack);

  const url =
    `${FRANKFURTER_BASE}/${formatDate(startDate)}..${formatDate(endDate)}` +
    `?from=${encodeURIComponent(fromCurrency)}` +
    `&to=${encodeURIComponent(toCurrency)}`;

  console.log(`[frankfurter] Fetching: ${url}`);

  const response = await fetch(url);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Frankfurter returned HTTP ${response.status}: ${text}`);
  }

  const data: FrankfurterTimeSeries = await response.json();

  if (!data.rates || Object.keys(data.rates).length === 0) {
    throw new Error(`No currency data found for pair: ${pair}`);
  }

  console.log(`[frankfurter] Got ${Object.keys(data.rates).length} data points for ${pair}`);

  // Convert rates object to ChartPoint[]
  // Frankfurter returns { "2024-01-15": { "IDR": 15600.5 }, ... }
  const points: ChartPoint[] = Object.entries(data.rates).map(([date, rateObj]) => ({
    date,
    value: rateObj[toCurrency],
  }));

  // Sort newest-first to match other providers
  points.sort((a, b) => b.date.localeCompare(a.date));

  return points;
}
