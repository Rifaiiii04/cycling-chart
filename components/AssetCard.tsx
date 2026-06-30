"use client";

import React, { useEffect, useState } from "react";
import { FaChevronRight } from "react-icons/fa";
import SparklineChart, { SparklineSkeleton } from "./SparklineChart";
import type { FinanceResponse, ChartPoint } from "@/types/chart";

interface AssetCardProps {
  symbol: string;
  category: string;
  color: string;
  onClick: () => void;
}

export default function AssetCard({ symbol, category, color, onClick }: AssetCardProps) {
  const [chartData, setChartData] = useState<number[]>([]);
  const [latestPrice, setLatestPrice] = useState<number | null>(null);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const isCurrency = symbol.includes("/");

  useEffect(() => {
    let cancelled = false;

    const fetchPreview = async () => {
      try {
        const res = await fetch(
          `/api/finance?category=${encodeURIComponent(category)}&asset=${encodeURIComponent(symbol)}&timeframe=preview`
        );
        const json: FinanceResponse = await res.json();

        if (cancelled) return;

        if (!json.success || !json.data || json.data.length === 0) {
          setHasError(true);
          setLoading(false);
          return;
        }

        const points: ChartPoint[] = json.data;
        const values = points.map((p) => p.value);
        const reversed = [...values].reverse();
        setChartData(reversed);
        setLatestPrice(points[0].value);

        if (values.length >= 2) {
          const newest = values[0];
          const oldest = values[values.length - 1];
          setPriceChange(((newest - oldest) / oldest) * 100);
        }
      } catch {
        if (!cancelled) setHasError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    // Stagger based on category to avoid hitting one provider too fast
    // Stocks (Finnhub 60/min) and crypto (CoinGecko 30/min) need spacing
    const baseDelay = category === "crypto" ? 2500 : 1000;
    const delay = Math.random() * baseDelay + 500;
    const timer = setTimeout(fetchPreview, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [symbol, category]);

  const isUp = priceChange >= 0;
  const changeColor = isUp ? "#22C55E" : "#EF4444";

  return (
    <button
      onClick={onClick}
      className="glass-card p-4 text-left w-full group cursor-pointer relative overflow-hidden flex flex-col gap-2"
      id={`asset-card-${symbol.replace("/", "-")}`}
    >
      {/* Hover glow */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 80%, ${color}10 0%, transparent 70%)`,
        }}
      />

      {/* Header row */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-1 h-6 rounded-full" style={{ background: color }} />
          <span className="text-sm font-bold text-white">{symbol}</span>
        </div>
        {!loading && !hasError && latestPrice !== null && (
          <span
            className="text-[11px] font-semibold flex items-center gap-0.5"
            style={{ color: changeColor }}
          >
            {isUp ? "▲" : "▼"} {Math.abs(priceChange).toFixed(1)}%
          </span>
        )}
      </div>

      {/* Price */}
      {!loading && !hasError && latestPrice !== null && (
        <div className="relative z-10 pl-3.5">
          <span className="text-base font-bold text-white">
            {isCurrency ? "" : "$"}
            {latestPrice.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
      )}

      {/* Sparkline chart */}
      <div className="relative z-10 w-full mt-auto">
        {loading ? (
          <SparklineSkeleton width={180} height={40} className="w-full" />
        ) : chartData.length >= 2 ? (
          <SparklineChart
            data={chartData}
            color={color}
            width={180}
            height={40}
            strokeWidth={1.5}
            className="w-full"
          />
        ) : (
          <div
            className="flex items-center justify-center text-[11px] rounded-lg"
            style={{ height: 40, color: "var(--color-text-muted)", background: "rgba(255,255,255,0.02)" }}
          >
            {hasError ? "Retry later" : "No data"}
          </div>
        )}
      </div>

      {/* Arrow */}
      <div
        className="absolute right-3 top-1/2 -translate-y-1/2 transition-transform duration-300 group-hover:translate-x-1 z-10"
        style={{ color: "rgba(255,255,255,0.15)" }}
      >
        <FaChevronRight size={10} />
      </div>
    </button>
  );
}
