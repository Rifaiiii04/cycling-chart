export type ChartPoint = {
  date: string;
  value: number;
};

/** Finnhub stock candle response */
export interface FinnhubCandleResponse {
  c: number[];  // close prices
  h: number[];  // high prices
  l: number[];  // low prices
  o: number[];  // open prices
  t: number[];  // timestamps (unix)
  v: number[];  // volumes
  s: string;    // status: "ok" | "no_data"
}

/** CoinGecko market chart response */
export interface CoinGeckoMarketChart {
  prices: [number, number][];       // [timestamp, price]
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

/** Frankfurter time series response */
export interface FrankfurterTimeSeries {
  amount: number;
  base: string;
  start_date: string;
  end_date: string;
  rates: Record<string, Record<string, number>>;
}

/** API response for successful requests */
export interface FinanceSuccessResponse {
  success: true;
  data: ChartPoint[];
}

/** API response for failed requests */
export interface FinanceErrorResponse {
  success: false;
  error: string;
}

export type FinanceResponse = FinanceSuccessResponse | FinanceErrorResponse;
