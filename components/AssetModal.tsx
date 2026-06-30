"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FaTimes, FaPlay } from "react-icons/fa";
import SparklineChart, { SparklineSkeleton } from "./SparklineChart";
import {
  useGameStore,
  TIMEFRAME_LABELS,
  CATEGORY_COLORS,
  getCategoryForAsset,
  type Timeframe,
  type Vehicle,
} from "@/store/game-store";
import type { ChartPoint, FinanceResponse } from "@/types/chart";

interface AssetModalProps {
  asset: string;
  onClose: () => void;
}

const VEHICLES: { id: Vehicle; label: string; img: string }[] = [
  { id: "bicycle", label: "Bicycle", img: "/Bicycle.png" },
  { id: "motocross", label: "MotoCross", img: "/MotoCross.png" },
];

export default function AssetModal({ asset, onClose }: AssetModalProps) {
  const router = useRouter();
  const {
    selectedTimeframe,
    selectedVehicle,
    setAsset,
    setCategory,
    setTimeframe,
    setVehicle,
  } = useGameStore();

  const [chartData, setChartData] = useState<number[]>([]);
  const [loadingChart, setLoadingChart] = useState(true);

  const category = getCategoryForAsset(asset);
  const color = CATEGORY_COLORS[category];

  // Set asset on mount
  useEffect(() => {
    setCategory(category);
    setAsset(asset);
  }, [asset, category, setCategory, setAsset]);

  // Fetch chart data for preview (uses selected timeframe or default to 1m)
  useEffect(() => {
    let cancelled = false;
    setLoadingChart(true);

    const tf = selectedTimeframe || "1m";

    const apiCategory = category === "stocks" ? "stock" : category;

    fetch(
      `/api/finance?category=${apiCategory}&asset=${encodeURIComponent(asset)}&timeframe=${tf}`
    )
      .then((res) => res.json())
      .then((json: FinanceResponse) => {
        if (cancelled) return;
        if (!json.success || !Array.isArray(json.data) || json.data.length === 0) {
          setChartData([]);
        } else {
          const values = json.data.map((p: ChartPoint) => p.value);
          setChartData([...values].reverse());
        }
      })
      .catch(() => setChartData([]))
      .finally(() => {
        if (!cancelled) setLoadingChart(false);
      });

    return () => {
      cancelled = true;
    };
  }, [asset, selectedTimeframe]);

  // Close on escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const canStart = selectedTimeframe !== null;

  const handleStart = () => {
    if (!canStart) return;
    router.push("/play");
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content p-6" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg"
              style={{ background: `${color}15`, color }}
            >
              {asset.slice(0, 2)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{asset}</h2>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                Select timeframe & vehicle
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/10"
            style={{ color: "var(--color-text-muted)" }}
            id="modal-close"
          >
            <FaTimes size={16} />
          </button>
        </div>

        {/* Chart preview */}
        <div
          className="rounded-2xl p-4 mb-5"
          style={{
            background: "rgba(0,0,0,0.3)",
            border: "1px solid var(--color-border)",
          }}
        >
          {loadingChart ? (
            <SparklineSkeleton width={440} height={120} className="w-full" />
          ) : chartData.length >= 2 ? (
            <SparklineChart
              data={chartData}
              color={color}
              width={440}
              height={120}
              strokeWidth={2}
              className="w-full"
            />
          ) : (
            <div
              className="flex items-center justify-center text-sm rounded-xl"
              style={{
                height: 120,
                color: "var(--color-text-muted)",
              }}
            >
              No chart data available
            </div>
          )}
        </div>

        {/* Timeframe */}
        <div className="mb-5">
          <p
            className="text-xs font-medium uppercase tracking-wider mb-2.5"
            style={{ color: "var(--color-text-muted)" }}
          >
            Timeframe
          </p>
          <div className="flex gap-2">
            {(Object.entries(TIMEFRAME_LABELS) as [Timeframe, string][]).map(
              ([value, label]) => {
                const isSelected = selectedTimeframe === value;
                return (
                  <button
                    key={value}
                    onClick={() => setTimeframe(value)}
                    className="flex-1 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border"
                    style={{
                      background: isSelected ? `${color}15` : "rgba(255,255,255,0.03)",
                      borderColor: isSelected ? color : "var(--color-border)",
                      color: isSelected ? color : "var(--color-text)",
                    }}
                    id={`timeframe-${value}`}
                  >
                    {label}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Vehicle selector */}
        <div className="mb-6">
          <p
            className="text-xs font-medium uppercase tracking-wider mb-2.5"
            style={{ color: "var(--color-text-muted)" }}
          >
            Vehicle
          </p>
          <div className="grid grid-cols-2 gap-2">
            {VEHICLES.map((v) => {
              const isSelected = selectedVehicle === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setVehicle(v.id)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200"
                  style={{
                    background: isSelected ? `${color}10` : "rgba(255,255,255,0.03)",
                    borderColor: isSelected ? color : "var(--color-border)",
                  }}
                  id={`vehicle-${v.id}`}
                >
                  <Image
                    src={v.img}
                    alt={v.label}
                    width={36}
                    height={36}
                    className="object-contain"
                  />
                  <span
                    className="text-sm font-semibold"
                    style={{ color: isSelected ? color : "var(--color-text)" }}
                  >
                    {v.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start button */}
        <button
          onClick={handleStart}
          disabled={!canStart}
          className="w-full py-4 rounded-xl font-bold text-base flex items-center justify-center gap-2 transition-all duration-300"
          style={{
            background: canStart
              ? `linear-gradient(135deg, ${color}, ${color}CC)`
              : "rgba(255,255,255,0.05)",
            color: canStart ? "white" : "var(--color-text-muted)",
            cursor: canStart ? "pointer" : "not-allowed",
            boxShadow: canStart ? `0 4px 20px ${color}40` : "none",
          }}
          id="start-riding"
        >
          <FaPlay size={12} />
          Start Riding
        </button>
      </div>
    </div>
  );
}
