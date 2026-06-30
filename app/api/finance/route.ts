import { NextResponse, NextRequest } from "next/server";
import type { ChartPoint } from "@/types/chart";
import { fetchStockData } from "@/lib/providers/finnhub";
import { fetchCryptoData } from "@/lib/providers/coingecko";
import { fetchCurrencyData } from "@/lib/providers/frankfurter";

// ── In-memory cache ──────────────────────────────────────
const cache = new Map<string, { data: ChartPoint[]; timestamp: number }>();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

// ── Category detection (for backwards compatibility) ─────
type AssetCategory = "stock" | "crypto" | "currency";

const CRYPTO_SYMBOLS = ["BTC", "ETH", "SOL", "DOGE", "BNB", "XRP", "ADA", "DOT", "AVAX", "MATIC", "LINK", "SHIB"];

function detectCategory(symbol: string): AssetCategory {
  if (symbol.includes("/")) return "currency";
  if (CRYPTO_SYMBOLS.includes(symbol.toUpperCase())) return "crypto";
  return "stock";
}

// ── Retry with exponential backoff (network errors only) ─
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Don't retry for invalid input errors
      if (
        lastError.message.includes("Unknown crypto symbol") ||
        lastError.message.includes("Invalid currency pair") ||
        lastError.message.includes("not configured")
      ) {
        throw lastError;
      }

      console.warn(
        `[finance] Attempt ${attempt + 1}/${maxRetries} failed:`,
        lastError.message
      );

      if (attempt < maxRetries - 1) {
        const delay = Math.pow(2, attempt) * 500;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error("Failed after retries");
}

// ── Route provider mapping ───────────────────────────────
function getProviderName(category: AssetCategory): string {
  switch (category) {
    case "stock": return "Finnhub";
    case "crypto": return "CoinGecko";
    case "currency": return "Frankfurter";
  }
}

async function fetchByCategory(
  category: AssetCategory,
  asset: string,
  timeframe: string
): Promise<ChartPoint[]> {
  switch (category) {
    case "stock":
      return fetchStockData(asset, timeframe);
    case "crypto":
      return fetchCryptoData(asset, timeframe);
    case "currency":
      return fetchCurrencyData(asset, timeframe);
  }
}

// ── Route handler ────────────────────────────────────────
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;

  // Support both new format (?category=&asset=) and legacy (?symbol=)
  const asset = (
    searchParams.get("asset") ||
    searchParams.get("symbol") ||
    "NVDA"
  ).trim();

  const timeframe = searchParams.get("timeframe") || "1m";

  // Category: explicit param or auto-detect from asset
  const explicitCategory = searchParams.get("category");
  let category: AssetCategory;

  if (explicitCategory === "stock" || explicitCategory === "stocks") {
    category = "stock";
  } else if (explicitCategory === "crypto") {
    category = "crypto";
  } else if (explicitCategory === "currency") {
    category = "currency";
  } else {
    category = detectCategory(asset);
  }

  const provider = getProviderName(category);
  const cacheKey = `${category}:${asset.toUpperCase()}:${timeframe}`;

  console.log(`[finance] ─── Request ───`);
  console.log(`[finance]   category  : ${category}`);
  console.log(`[finance]   asset     : ${asset}`);
  console.log(`[finance]   timeframe : ${timeframe}`);
  console.log(`[finance]   provider  : ${provider}`);

  // ── Check cache ──
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`[finance]   cache     : HIT (${cached.data.length} points)`);
    return NextResponse.json({ success: true, data: cached.data });
  }

  console.log(`[finance]   cache     : MISS — fetching from ${provider}`);

  // ── Fetch from provider ──
  try {
    const chartData = await withRetry(() =>
      fetchByCategory(category, asset, timeframe)
    );

    if (chartData.length === 0) {
      console.error(`[finance]   result    : No data returned`);
      return NextResponse.json(
        { success: false, error: `No data found for ${asset}` },
        { status: 404 }
      );
    }

    console.log(`[finance]   result    : ${chartData.length} data points`);

    // ── Cache the result ──
    cache.set(cacheKey, { data: chartData, timestamp: Date.now() });

    return NextResponse.json({ success: true, data: chartData });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`[finance]   error     : ${message}`);

    // Determine HTTP status code
    let status = 500;
    if (message.includes("rate limit")) status = 429;
    if (message.includes("Invalid") || message.includes("Unknown")) status = 400;
    if (message.includes("No") && message.includes("found")) status = 404;
    if (message.includes("not configured")) status = 500;

    return NextResponse.json(
      { success: false, error: message },
      { status }
    );
  }
}
